import { useState, type CSSProperties, type MouseEvent } from "react";
import { BACKGROUNDS, CHARACTERS_DATA, EXPRESSIONS_LIST, STORY_DATA } from "@/data";
import { readNestedVar, type CameraState, type FilterState, type StageSlots } from "@/engine/interpreter";
import {
  FILTER_PRESETS_LIST,
  FX_EFFECTS_LIST,
  OVERLAY_IDS_LIST,
  type AnimType,
  type FilterPreset,
  type FxEffectType,
  type OverlayAction,
  type OverlayId,
  type SlotId
} from "@/schemas/storySchema";

interface HudLayerProps {
  currentScene: string | null;
  vars: Record<string, unknown>;
  characters: StageSlots;
  activeOverlays: OverlayId[];
  activeFilter: FilterState;
  camera: CameraState;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenPause: () => void;
  onRestart: () => void;
  onJumpToScene: (sceneId: string) => void;
  onSetBackground: (bg: string) => void;
  onShowCharacter: (
    charId: string,
    slot: SlotId,
    options?: { expression?: string; anim?: AnimType }
  ) => void;
  onHideCharacter: (slot: SlotId, anim?: AnimType) => void;
  onSetExpression: (charId: string, expr: string) => void;
  onClearCharacters: (anim?: AnimType) => void;
  onTriggerFx: (effect: FxEffectType) => void;
  onSetOverlay: (action: OverlayAction, id?: OverlayId) => void;
  onSetFilter: (preset: FilterPreset) => void;
  onSetCamera: (patch: Partial<CameraState> & { reset?: boolean }) => void;
}

const ROMANCE_TARGETS = ["html", "js"] as const;

export default function HudLayer({
  currentScene,
  vars,
  characters,
  activeOverlays,
  activeFilter,
  camera,
  isMuted,
  onToggleMute,
  onOpenPause,
  onRestart,
  onJumpToScene,
  onSetBackground,
  onShowCharacter,
  onHideCharacter,
  onSetExpression,
  onClearCharacters,
  onTriggerFx,
  onSetOverlay,
  onSetFilter,
  onSetCamera
}: HudLayerProps) {
  const [debugOpen, setDebugOpen] = useState(false);
  const [selectedAnim, setSelectedAnim] = useState<AnimType>("fade");
  const [selectedExpr, setSelectedExpr] = useState("neutro");

  const isDev = import.meta.env.DEV;
  const sceneIds = Object.keys(STORY_DATA.scenes);

  const handleToggleChar = (e: MouseEvent<HTMLButtonElement>, charId: string, slot: SlotId) => {
    e.currentTarget.blur();
    if (characters[slot]?.id === charId) {
      onHideCharacter(slot, selectedAnim);
    } else {
      onShowCharacter(charId, slot, {
        expression: selectedExpr,
        anim: selectedAnim
      });
    }
  };

  const handleApplyExpression = (e: MouseEvent<HTMLButtonElement>, expr: string) => {
    e.currentTarget.blur();
    setSelectedExpr(expr);
    (["left", "center", "right"] as const).forEach((slot) => {
      const active = characters[slot];
      if (active) {
        onSetExpression(active.id, expr);
      }
    });
  };

  const handleToggleOverlay = (e: MouseEvent<HTMLButtonElement>, id: OverlayId) => {
    e.currentTarget.blur();
    const isActive = activeOverlays.includes(id);
    onSetOverlay(isActive ? "stop" : "start", id);
  };

  return (
    <div id="layer-ui" className="layer" onClick={(e) => e.stopPropagation()}>
      <div id="ui-top-bar" className="ui-top-bar">
        <div className="ui-left-group">
          <span className="ui-title">&lt;LoverCode /&gt; ♥</span>

          <div className="affection-hud-bar" aria-label="Nível de afeição">
            {ROMANCE_TARGETS.map((charKey) => {
              const score = Number(readNestedVar(vars, `affection.${charKey}`)) || 0;
              const charDef = CHARACTERS_DATA[charKey];
              const color = charDef?.color ?? "#ff6fa5";
              const name = charDef?.name ?? charKey.toUpperCase();

              return (
                <span
                  key={charKey}
                  className="affection-hud-pill"
                  style={{ "--pill-color": color } as CSSProperties}
                  title={`Afeição de ${name}: ${score}`}
                >
                  <span className="affection-hud-heart">{score > 0 ? "♥" : "♡"}</span>
                  <span>{name}</span>
                  <strong>{score}</strong>
                </span>
              );
            })}
          </div>
        </div>

        <div className="ui-controls-placeholder">
          {isDev && (
            <>
              <button
                type="button"
                className="ui-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestart();
                }}
                title="Reiniciar roteiro desde a cena inicial"
              >
                Reiniciar Cena
              </button>
              <button
                type="button"
                className={`ui-btn ${debugOpen ? "is-active" : ""}`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setDebugOpen((prev) => !prev);
                }}
                title="Mostrar/ocultar painel de inspeção (apenas em DEV)"
              >
                Teste Palco
              </button>
            </>
          )}

          <button
            type="button"
            className="ui-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            title={isMuted ? "Reativar áudio (Tecla M)" : "Silenciar áudio (Tecla M)"}
          >
            {isMuted ? "🔇" : "🔊"}
          </button>

          <button
            type="button"
            className="ui-btn ui-pause-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenPause();
            }}
            title="Abrir Menu de Pausa (ESC)"
          >
            ⏸ Menu
          </button>
        </div>
      </div>

      {isDev && debugOpen && (
        <div id="stage-debug-panel" className="stage-debug-panel">
          <div className="debug-row">
            <span className="debug-label">Cena:</span>
            {sceneIds.map((id) => (
              <button
                key={id}
                type="button"
                className={currentScene === id ? "is-active" : ""}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onJumpToScene(id);
                }}
              >
                {id}
              </button>
            ))}
          </div>

          <div className="debug-row">
            <span className="debug-label">Fundo:</span>
            {Object.entries(BACKGROUNDS).map(([bgKey, bgMeta]) => (
              <button
                key={bgKey}
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSetBackground(bgKey);
                }}
              >
                {bgMeta.label}
              </button>
            ))}
          </div>

          <div className="debug-row">
            <span className="debug-label">Animação:</span>
            {(["fade", "slide"] as const).map((anim) => (
              <button
                key={anim}
                type="button"
                className={selectedAnim === anim ? "is-active" : ""}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setSelectedAnim(anim);
                }}
              >
                {anim}
              </button>
            ))}
          </div>

          <div className="debug-row">
            <span className="debug-label">Expressão:</span>
            {EXPRESSIONS_LIST.map((expr) => (
              <button
                key={expr}
                type="button"
                className={selectedExpr === expr ? "is-active" : ""}
                onClick={(e) => handleApplyExpression(e, expr)}
              >
                {expr}
              </button>
            ))}
          </div>

          <div className="debug-row">
            <span className="debug-label">Personagem:</span>
            <button
              type="button"
              className={characters.left?.id === "html" ? "is-active" : ""}
              onClick={(e) => handleToggleChar(e, "html", "left")}
            >
              Heather (Esq)
            </button>
            <button
              type="button"
              className={characters.center?.id === "css" ? "is-active" : ""}
              onClick={(e) => handleToggleChar(e, "css", "center")}
            >
              Criss (Centro)
            </button>
            <button
              type="button"
              className={characters.right?.id === "js" ? "is-active" : ""}
              onClick={(e) => handleToggleChar(e, "js", "right")}
            >
              Jared (Dir)
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onClearCharacters(selectedAnim);
              }}
            >
              Limpar
            </button>
          </div>

          <div className="debug-row">
            <span className="debug-label">FX:</span>
            {FX_EFFECTS_LIST.map((fx) => (
              <button
                key={fx}
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTriggerFx(fx);
                }}
              >
                {fx}
              </button>
            ))}
          </div>

          <div className="debug-row">
            <span className="debug-label">Overlay:</span>
            {OVERLAY_IDS_LIST.map((ov) => (
              <button
                key={ov}
                type="button"
                className={activeOverlays.includes(ov) ? "is-active" : ""}
                onClick={(e) => handleToggleOverlay(e, ov)}
              >
                {ov}
              </button>
            ))}
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onSetOverlay("clear");
              }}
            >
              Limpar
            </button>
          </div>

          <div className="debug-row">
            <span className="debug-label">Filtro:</span>
            {FILTER_PRESETS_LIST.map((flt) => (
              <button
                key={flt}
                type="button"
                className={activeFilter.preset === flt ? "is-active" : ""}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSetFilter(flt);
                }}
              >
                {flt}
              </button>
            ))}
          </div>

          <div className="debug-row">
            <span className="debug-label">Câmera:</span>
            {(["left", "center", "right"] as const).map((focus) => (
              <button
                key={focus}
                type="button"
                className={camera.zoom > 1 && camera.focus === focus ? "is-active" : ""}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSetCamera({ zoom: 1.24, focus, panX: 0, panY: 0 });
                }}
              >
                Zoom {focus}
              </button>
            ))}
            <button
              type="button"
              className={camera.zoom === 1 ? "is-active" : ""}
              onClick={(e) => {
                e.currentTarget.blur();
                onSetCamera({ reset: true });
              }}
            >
              Reset
            </button>
          </div>

          <div className="debug-vars-box">
            <span className="debug-label">Variáveis:</span>
            <code>{JSON.stringify(vars)}</code>
          </div>
        </div>
      )}
    </div>
  );
}
