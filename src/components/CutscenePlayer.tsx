import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import CssArtCanvas from "@/components/CssArtCanvas";
import EffectsLayer from "@/components/EffectsLayer";
import { CUTSCENES_DATA } from "@/data";
import type { FxTriggerEvent } from "@/engine/interpreter";
import type { CutsceneDefinition } from "@/schemas/storySchema";

interface CutscenePlayerProps {
  cutsceneId: string | null;
  skipMode: boolean;
  isPaused: boolean;
  disableFlashes?: boolean;
  reduceMotion?: boolean;
  shakeIntensity?: "off" | "subtle" | "normal";
  onPlayBgm: (trackId: string) => void;
  onPlaySfx: (sfxId: string) => void;
  onUnlockCg: (cgIds: string | string[]) => void;
  onComplete: () => void;
}

const LETTERBOX_OUT_MS = 340;
const CTRL_HOLD_MS = 520;

export default function CutscenePlayer({
  cutsceneId,
  skipMode,
  isPaused,
  disableFlashes = false,
  reduceMotion = false,
  shakeIntensity = "normal",
  onPlayBgm,
  onPlaySfx,
  onUnlockCg,
  onComplete
}: CutscenePlayerProps) {
  const definition: CutsceneDefinition | undefined = cutsceneId
    ? CUTSCENES_DATA.cutscenes[cutsceneId]
    : undefined;

  const [stepIndex, setStepIndex] = useState(0);
  const [stepFx, setStepFx] = useState<FxTriggerEvent | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const [ctrlProgress, setCtrlProgress] = useState(0);

  const closingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ctrlIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const triggerExit = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    if (closingTimerRef.current) clearTimeout(closingTimerRef.current);
    closingTimerRef.current = setTimeout(() => {
      onComplete();
    }, LETTERBOX_OUT_MS);
  }, [isClosing, onComplete]);

  // Reseta estados sempre que uma nova cutscene iniciar
  useEffect(() => {
    setStepIndex(0);
    setStepFx(null);
    setIsClosing(false);
    setCtrlProgress(0);
    return () => {
      if (closingTimerRef.current) clearTimeout(closingTimerRef.current);
      if (ctrlIntervalRef.current) clearInterval(ctrlIntervalRef.current);
    };
  }, [cutsceneId]);

  // Se o ID não existir no catálogo, avança imediatamente sem travar o jogo
  useEffect(() => {
    if (cutsceneId && !definition) {
      onComplete();
    }
  }, [cutsceneId, definition, onComplete]);

  // Desbloqueia CG(s) vinculadas à cutscene assim que ela inicia
  useEffect(() => {
    if (definition?.unlockCg) {
      onUnlockCg(definition.unlockCg);
    }
  }, [definition, onUnlockCg]);

  const currentStep = definition?.steps[stepIndex];

  // Dispara BGM, SFX e FX instantâneo do passo atual
  useEffect(() => {
    if (!currentStep || isClosing) return;
    if (currentStep.bgm) {
      onPlayBgm(currentStep.bgm);
    }
    if (currentStep.sfx) {
      onPlaySfx(currentStep.sfx);
    }
    if (currentStep.fx) {
      setStepFx({
        id: Date.now() + stepIndex,
        effect: currentStep.fx,
        intensity: currentStep.fxIntensity || "normal",
        duration: 700
      });
    } else {
      setStepFx(null);
    }
  }, [currentStep, stepIndex, isClosing, onPlayBgm, onPlaySfx]);

  const advanceStepOrFinish = useCallback(() => {
    if (isClosing) return;
    if (!definition) {
      onComplete();
      return;
    }
    if (stepIndex + 1 < definition.steps.length) {
      setStepIndex((prev) => prev + 1);
    } else {
      triggerExit();
    }
  }, [definition, stepIndex, isClosing, onComplete, triggerExit]);

  // Avanço automático por tempo (considerando duration + wait opcional)
  useEffect(() => {
    if (!definition || !currentStep || isPaused || isClosing) return undefined;
    const baseDuration = (currentStep.duration ?? 3400) + (currentStep.wait ?? 0);
    const waitMs = skipMode ? 120 : baseDuration;
    const timer = setTimeout(() => {
      advanceStepOrFinish();
    }, waitMs);
    return () => clearTimeout(timer);
  }, [definition, currentStep, isPaused, isClosing, skipMode, advanceStepOrFinish]);

  // Segurar Ctrl preenche indicador para pular cutscene; Espaço/Enter avança quadro
  useEffect(() => {
    if (!definition || isPaused || isClosing) return undefined;
    const canSkip = definition.skippable !== false;

    const clearCtrlHold = () => {
      if (ctrlIntervalRef.current) {
        clearInterval(ctrlIntervalRef.current);
        ctrlIntervalRef.current = null;
      }
      setCtrlProgress(0);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        canSkip &&
        (e.key === "Control" || e.code === "ControlLeft" || e.code === "ControlRight")
      ) {
        if (!ctrlIntervalRef.current) {
          const startedAt = Date.now();
          ctrlIntervalRef.current = setInterval(() => {
            const elapsed = Date.now() - startedAt;
            const pct = Math.min(100, Math.round((elapsed / CTRL_HOLD_MS) * 100));
            setCtrlProgress(pct);
            if (pct >= 100) {
              clearCtrlHold();
              triggerExit();
            }
          }, 30);
        }
        return;
      }

      if (e.repeat) return;
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        advanceStepOrFinish();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Control" || e.code === "ControlLeft" || e.code === "ControlRight") {
        clearCtrlHold();
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      clearCtrlHold();
    };
  }, [definition, isPaused, isClosing, triggerExit, advanceStepOrFinish]);

  if (!definition || !currentStep) return null;

  const canSkip = definition.skippable !== false;
  const resolvedShakeIntensity =
    reduceMotion || shakeIntensity === "off"
      ? null
      : shakeIntensity === "subtle"
        ? "soft"
        : stepFx?.intensity || "normal";
  const shakeClass =
    stepFx?.effect === "shake" && resolvedShakeIntensity
      ? `is-shaking-${resolvedShakeIntensity}`
      : "";
  const filterPreset = currentStep.filter || "none";
  const stepOverlays = currentStep.overlay ? [currentStep.overlay] : [];
  const kenBurns = reduceMotion ? "none" : currentStep.kenBurns || "zoomIn";

  const camZoom = currentStep.camera?.zoom ?? 1;
  const camFocus = currentStep.camera?.focus ?? "center";
  const camOriginX = camFocus === "left" ? "24%" : camFocus === "right" ? "76%" : "50%";
  const viewportStyle = {
    "--cs-cam-zoom": camZoom,
    "--cs-cam-origin-x": camOriginX
  } as CSSProperties;

  const animDurationMs = (currentStep.duration ?? 3400) + (currentStep.wait ?? 0) + 400;

  return (
    <div
      className={`layer cutscene-player ${isClosing ? "is-closing" : ""}`.trim()}
      role="region"
      aria-label={`Cutscene: ${definition.title}`}
      onClick={(e) => {
        e.stopPropagation();
        advanceStepOrFinish();
      }}
    >
      <div
        className={`cutscene-viewport ${shakeClass}`.trim()}
        data-filter={filterPreset}
        style={viewportStyle}
      >
        <div className="cutscene-camera-frame">
          {currentStep.image ? (
            <img
              key={`${cutsceneId}-${stepIndex}-${currentStep.image}`}
              src={currentStep.image}
              alt={definition.title}
              className={`cutscene-frame-img kb-${kenBurns}`}
              style={{ animationDuration: `${animDurationMs}ms` }}
              draggable={false}
            />
          ) : currentStep.cssScene ? (
            <div
              key={`${cutsceneId}-${stepIndex}-${currentStep.cssScene}`}
              className={`cutscene-frame-img kb-${kenBurns}`}
              style={{ animationDuration: `${animDurationMs}ms` }}
            >
              <CssArtCanvas preset={currentStep.cssScene} />
            </div>
          ) : null}
        </div>

        <EffectsLayer
          position="back"
          activeOverlays={stepOverlays}
          disableFlashes={disableFlashes}
        />
        <EffectsLayer
          position="front"
          activeOverlays={stepOverlays}
          activeFx={stepFx}
          disableFlashes={disableFlashes}
        />
      </div>

      {/* Barras cinematográficas (Letterbox) com entrada e saída automáticas */}
      <div className="cutscene-letterbox cutscene-letterbox-top">
        <span className="cutscene-badge">✦ {definition.title}</span>

        {canSkip && (
          <button
            type="button"
            className="cutscene-skip-btn"
            style={{ "--skip-pct": `${ctrlProgress}%` } as CSSProperties}
            onClick={(e) => {
              e.stopPropagation();
              triggerExit();
            }}
            title="Clique ou segure Ctrl para pular a cutscene"
          >
            <span className="cutscene-skip-fill" aria-hidden="true" />
            <span className="cutscene-skip-label">
              {ctrlProgress > 0 ? "Pulando..." : "Pular Cutscene (Segure Ctrl) ⏭"}
            </span>
          </button>
        )}
      </div>

      <div className="cutscene-letterbox cutscene-letterbox-bottom">
        {currentStep.caption && (
          <p key={stepIndex} className="cutscene-caption">
            {currentStep.speaker && (
              <strong className="cutscene-speaker">{currentStep.speaker}: </strong>
            )}
            {currentStep.caption}
          </p>
        )}

        <div className="cutscene-progress" aria-hidden="true">
          {definition.steps.map((_, idx) => (
            <span
              key={idx}
              className={`cutscene-dot ${idx === stepIndex ? "is-active" : idx < stepIndex ? "is-done" : ""}`.trim()}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
