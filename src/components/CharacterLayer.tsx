import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CHARACTERS_DATA } from "@/data";
import type { SlotExitAnims, StageSlots } from "@/engine/interpreter";
import type { AnimType, SlotId, SpriteFxType } from "@/schemas/storySchema";

const SLOT_ORDER: SlotId[] = ["left", "center", "right"];
const EXIT_DURATION_MS = 320;

interface RenderedSlotEntry {
  id: string;
  expression: string;
  anim: AnimType;
  spriteFx?: SpriteFxType;
  isExiting: boolean;
  mountKey: string;
}

interface CharacterLayerProps {
  characters: StageSlots;
  lastExitAnims: SlotExitAnims;
  activeSpeakerId: string;
}

export default function CharacterLayer({
  characters,
  lastExitAnims,
  activeSpeakerId
}: CharacterLayerProps) {
  const [renderedSlots, setRenderedSlots] = useState<Record<SlotId, RenderedSlotEntry | null>>({
    left: null,
    center: null,
    right: null
  });
  const exitTimersRef = useRef<Partial<Record<SlotId, ReturnType<typeof setTimeout>>>>({});

  useEffect(() => {
    SLOT_ORDER.forEach((slot) => {
      const incoming = characters[slot];

      setRenderedSlots((prev) => {
        const current = prev[slot];

        if (incoming) {
          if (exitTimersRef.current[slot]) {
            clearTimeout(exitTimersRef.current[slot]);
            delete exitTimersRef.current[slot];
          }

          const isSameCharacter = current && !current.isExiting && current.id === incoming.id;
          return {
            ...prev,
            [slot]: {
              id: incoming.id,
              expression: incoming.expression || "neutro",
              anim: incoming.anim || "fade",
              spriteFx: incoming.spriteFx,
              isExiting: false,
              mountKey: isSameCharacter ? current.mountKey : `${incoming.id}-${Date.now()}`
            }
          };
        }

        if (current && !current.isExiting) {
          const exitAnim = lastExitAnims[slot] || current.anim || "fade";

          if (exitTimersRef.current[slot]) {
            clearTimeout(exitTimersRef.current[slot]);
          }
          exitTimersRef.current[slot] = setTimeout(() => {
            setRenderedSlots((latest) => {
              if (latest[slot]?.isExiting) {
                return { ...latest, [slot]: null };
              }
              return latest;
            });
            delete exitTimersRef.current[slot];
          }, EXIT_DURATION_MS);

          return {
            ...prev,
            [slot]: {
              ...current,
              anim: exitAnim,
              isExiting: true
            }
          };
        }

        return prev;
      });
    });
  }, [characters, lastExitAnims]);

  useEffect(() => {
    const timers = exitTimersRef.current;
    return () => {
      Object.values(timers).forEach((timer) => {
        if (timer) clearTimeout(timer);
      });
    };
  }, []);

  const hasActiveSpeakerOnStage = Boolean(
    activeSpeakerId &&
      SLOT_ORDER.some((slot) => {
        const slotItem = renderedSlots[slot];
        return slotItem && !slotItem.isExiting && slotItem.id === activeSpeakerId;
      })
  );

  return (
    <div id="layer-characters" className="layer">
      {SLOT_ORDER.map((slot) => {
        const entry = renderedSlots[slot];
        if (!entry) {
          return <div key={slot} id={`slot-${slot}`} className="char-slot" data-slot={slot} />;
        }

        const charInfo = CHARACTERS_DATA[entry.id];
        const name = charInfo?.name ?? entry.id;
        const code = charInfo?.code ?? `<${entry.id}>`;
        const role = charInfo?.role ?? "Placeholder";
        const color = charInfo?.color ?? "#ff6fa5";

        const exprKey =
          charInfo && charInfo.expressions[entry.expression] ? entry.expression : "neutro";
        const exprData = charInfo?.expressions[exprKey] ?? {
          label: entry.expression || "Neutro",
          face: "( • ‿ • )",
          moodColor: color,
          sprite: null
        };

        const isSpeaking = !entry.isExiting && activeSpeakerId === entry.id;
        const isDimmed = !entry.isExiting && hasActiveSpeakerOnStage && !isSpeaking;

        const animClass = entry.isExiting
          ? `anim-exit-${entry.anim === "slide" ? "slide" : "fade"}`
          : `anim-enter-${entry.anim === "slide" ? "slide" : "fade"}`;

        const stateClass = isSpeaking ? "is-speaking" : isDimmed ? "is-dimmed" : "";

        const customVars = {
          "--char-accent": color,
          "--expr-color": exprData.moodColor || color
        } as CSSProperties;

        const spriteFx = entry.spriteFx || "none";
        const hasBlush =
          spriteFx === "blush" || spriteFx === "deepBlush" || exprKey === "corado";
        const isDeepBlush = spriteFx === "deepBlush";

        return (
          <div key={slot} id={`slot-${slot}`} className="char-slot" data-slot={slot}>
            <div
              key={entry.mountKey}
              className={`char-sprite ${animClass} ${stateClass} ${spriteFx === "floatHat" ? "has-float-hat" : ""}`.trim()}
              data-char={entry.id}
              data-slot={slot}
              data-expression={exprKey}
              data-sprite-fx={spriteFx}
              style={customVars}
            >
              {spriteFx === "floatHat" && (
                <div className="char-floating-hat" aria-hidden="true">
                  <div className="hat-crown" />
                  <div className="hat-brim" />
                  <span className="hat-code-tag">top: -3px;</span>
                </div>
              )}

              <div className="char-avatar-head">
                <span className="char-face">{exprData.face}</span>
                {hasBlush && (
                  <span
                    className={`char-blush-marks ${isDeepBlush ? "is-deep" : ""}`.trim()}
                    aria-hidden="true"
                  >
                    <span>{"///"}</span>
                    <span>{"///"}</span>
                  </span>
                )}
              </div>

              <span className="char-sprite-code">{code}</span>

              <span className="char-expression-badge">{exprData.label}</span>

              <span className="char-sprite-role">
                {name} — {role}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
