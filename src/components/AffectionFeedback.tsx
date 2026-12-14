import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { AffectionFeedbackEvent, StageSlots } from "@/engine/interpreter";
import type { SlotId } from "@/schemas/storySchema";

interface ActiveToast extends AffectionFeedbackEvent {
  anchor: SlotId | "hud";
}

interface AffectionFeedbackProps {
  events: AffectionFeedbackEvent[];
  characters: StageSlots;
}

const TOAST_DURATION_MS = 2200;

function findCharacterSlot(characters: StageSlots, charId: string): SlotId | "hud" {
  const normalized = charId.toLowerCase();
  if (characters.left?.id === normalized) return "left";
  if (characters.center?.id === normalized) return "center";
  if (characters.right?.id === normalized) return "right";
  return "hud";
}

export default function AffectionFeedback({ events, characters }: AffectionFeedbackProps) {
  const [activeToasts, setActiveToasts] = useState<ActiveToast[]>([]);
  const lastSeenIdRef = useRef<number>(
    events.length > 0 ? events[events.length - 1].id : 0
  );
  const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    // Se o jogo reiniciou (contador voltou para 0), reseta o rastreador
    if (events.length === 0) {
      lastSeenIdRef.current = 0;
      setActiveToasts([]);
      return;
    }

    const fresh = events.filter((ev) => ev.id > lastSeenIdRef.current);
    if (fresh.length === 0) return;

    lastSeenIdRef.current = fresh[fresh.length - 1].id;

    const newToasts: ActiveToast[] = fresh.map((ev) => ({
      ...ev,
      anchor: findCharacterSlot(characters, ev.charId)
    }));

    setActiveToasts((prev) => [...prev, ...newToasts]);

    for (const toast of newToasts) {
      const timer = setTimeout(() => {
        setActiveToasts((current) => current.filter((item) => item.id !== toast.id));
        timersRef.current.delete(toast.id);
      }, TOAST_DURATION_MS);
      timersRef.current.set(toast.id, timer);
    }
  }, [events, characters]);

  useEffect(() => {
    const mapRef = timersRef.current;
    return () => {
      mapRef.forEach((timer) => clearTimeout(timer));
      mapRef.clear();
    };
  }, []);

  if (activeToasts.length === 0) {
    return null;
  }

  return (
    <div id="layer-feedback" className="layer" aria-live="polite">
      {activeToasts.map((toast) => {
        const isGain = toast.delta > 0;
        const sign = isGain ? `+${toast.delta}` : `${toast.delta}`;
        const style = {
          "--feedback-color": isGain ? toast.color : "#94a3b8"
        } as CSSProperties;

        return (
          <div
            key={toast.id}
            className={`affection-pop anchor-${toast.anchor} ${isGain ? "is-gain" : "is-loss"}`}
            style={style}
          >
            {isGain && (
              <div className="affection-FloatingHearts" aria-hidden="true">
                <span className="mini-heart h1">♥</span>
                <span className="mini-heart h2">♥</span>
                <span className="mini-heart h3">♥</span>
              </div>
            )}
            <div className="affection-badge">
              <span className="affection-icon" aria-hidden="true">
                {isGain ? "♥" : "♡"}
              </span>
              <span className="affection-label">
                {toast.charName} {sign}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
