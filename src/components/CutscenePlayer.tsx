import { useCallback, useEffect, useState } from "react";
import EffectsLayer from "@/components/EffectsLayer";
import { CUTSCENES_DATA } from "@/data";
import type { FxTriggerEvent } from "@/engine/interpreter";
import type { CutsceneDefinition } from "@/schemas/storySchema";

interface CutscenePlayerProps {
  cutsceneId: string | null;
  skipMode: boolean;
  isPaused: boolean;
  onPlayBgm: (trackId: string) => void;
  onPlaySfx: (sfxId: string) => void;
  onUnlockCg: (cgIds: string | string[]) => void;
  onComplete: () => void;
}

export default function CutscenePlayer({
  cutsceneId,
  skipMode,
  isPaused,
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

  // Reseta para o passo 0 sempre que uma nova cutscene iniciar
  useEffect(() => {
    setStepIndex(0);
    setStepFx(null);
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
    if (!currentStep) return;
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
  }, [currentStep, stepIndex, onPlayBgm, onPlaySfx]);

  const advanceStepOrFinish = useCallback(() => {
    if (!definition) {
      onComplete();
      return;
    }
    if (stepIndex + 1 < definition.steps.length) {
      setStepIndex((prev) => prev + 1);
    } else {
      onComplete();
    }
  }, [definition, stepIndex, onComplete]);

  // Avanço automático por tempo (ou imediato em modo Skip / segurando Ctrl)
  useEffect(() => {
    if (!definition || !currentStep || isPaused) return undefined;
    const waitMs = skipMode ? 140 : (currentStep.duration ?? 3400);
    const timer = setTimeout(() => {
      advanceStepOrFinish();
    }, waitMs);
    return () => clearTimeout(timer);
  }, [definition, currentStep, isPaused, skipMode, advanceStepOrFinish]);

  // Atalhos de teclado durante a cutscene (Espaço/Enter avança quadro, Ctrl pula cutscene)
  useEffect(() => {
    if (!definition || isPaused) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if ((e.key === "Control" || e.code === "ControlLeft" || e.code === "ControlRight") && definition.skippable !== false) {
        e.preventDefault();
        e.stopPropagation();
        onComplete();
        return;
      }
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        advanceStepOrFinish();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [definition, isPaused, onComplete, advanceStepOrFinish]);

  if (!definition || !currentStep) return null;

  const canSkip = definition.skippable !== false;
  const shakeClass =
    stepFx?.effect === "shake" ? `is-shaking-${stepFx.intensity || "normal"}` : "";
  const filterPreset = currentStep.filter || "none";
  const stepOverlays = currentStep.overlay ? [currentStep.overlay] : [];
  const kenBurns = currentStep.kenBurns || "zoomIn";

  return (
    <div
      className="layer cutscene-player"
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
      >
        <img
          key={`${cutsceneId}-${stepIndex}-${currentStep.image}`}
          src={currentStep.image}
          alt={definition.title}
          className={`cutscene-frame-img kb-${kenBurns}`}
          style={{ animationDuration: `${(currentStep.duration ?? 3400) + 400}ms` }}
          draggable={false}
        />

        <EffectsLayer position="back" activeOverlays={stepOverlays} />
        <EffectsLayer position="front" activeOverlays={stepOverlays} activeFx={stepFx} />
      </div>

      {/* Barras cinematográficas (Letterbox) */}
      <div className="cutscene-letterbox cutscene-letterbox-top">
        <span className="cutscene-badge">✦ {definition.title}</span>

        {canSkip && (
          <button
            type="button"
            className="cutscene-skip-btn"
            onClick={(e) => {
              e.stopPropagation();
              onComplete();
            }}
            title="Pular cutscene (Ctrl)"
          >
            Pular Cutscene ⏭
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
