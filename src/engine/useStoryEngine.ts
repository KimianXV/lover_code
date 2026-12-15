import { useCallback, useEffect, useRef, useState } from "react";
import { CHARACTERS_DATA, CUTSCENES_DATA } from "@/data";
import type {
  AnimType,
  FilterPreset,
  FxEffectType,
  FxIntensity,
  OverlayAction,
  OverlayId,
  SetOp,
  SlotId,
  StoryData
} from "@/schemas/storySchema";
import {
  advanceEngineAfterSay,
  advanceEngineAfterTimedStep,
  applyOverlayActionToList,
  clearCharactersFromState,
  cloneSerializable,
  createInitialEngineState,
  DEFAULT_CAMERA_STATE,
  jumpEngineToScene,
  normalizeEngineState,
  placeCharacterOnState,
  readNestedVar,
  removeCharacterFromState,
  selectEngineChoice,
  triggerInstantFxOnState,
  updateCharacterExpressionInState,
  writeNestedVar,
  type ActiveChoiceOption,
  type CameraState,
  type EngineState
} from "./interpreter";

declare global {
  interface Window {
    Stage?: {
      setBackground: (bgIdOrCss: string) => void;
      showCharacter: (
        charId: string,
        slotName?: SlotId,
        options?: { expression?: string; anim?: AnimType }
      ) => void;
      setCharacterExpression: (charId: string, expression?: string) => void;
      hideCharacter: (slotOrCharId: string, anim?: AnimType) => void;
      clearCharacters: (anim?: AnimType) => void;
      triggerFx: (effect: FxEffectType, intensity?: FxIntensity, duration?: number) => void;
      setOverlay: (action: OverlayAction, id?: OverlayId) => void;
      setFilter: (preset: FilterPreset, duration?: number) => void;
      setCamera: (patch: Partial<CameraState> & { reset?: boolean }) => void;
      getState: () => {
        background: string;
        characters: EngineState["characters"];
        activeOverlays: OverlayId[];
        activeFilter: EngineState["activeFilter"];
        camera: CameraState;
      };
    };
    Engine?: {
      restart: () => void;
      jumpToScene: (sceneId: string) => void;
      getVar: (path: string) => unknown;
      setVar: (path: string, val: unknown, op?: SetOp) => void;
      getState: () => EngineState;
    };
  }
}

/**
 * Hook React enxuto que conecta a UI ao interpretador puro (`interpreter.ts`).
 */
export function useStoryEngine(storyData: StoryData) {
  const [engineState, setEngineState] = useState<EngineState>(() =>
    createInitialEngineState(storyData, CHARACTERS_DATA, undefined, CUTSCENES_DATA)
  );

  const stateRef = useRef<EngineState>(engineState);
  stateRef.current = engineState;

  const setBackground = useCallback((bgIdOrCss: string) => {
    if (!bgIdOrCss) return;
    setEngineState((prev) => ({ ...prev, background: bgIdOrCss }));
  }, []);

  const showCharacter = useCallback(
    (
      charId: string,
      slotName: SlotId = "center",
      options: { expression?: string; anim?: AnimType } = {}
    ) => {
      if (!charId) return;
      setEngineState((prev) => placeCharacterOnState(prev, charId, slotName, options));
    },
    []
  );

  const setCharacterExpression = useCallback((charId: string, expression = "neutro") => {
    if (!charId) return;
    setEngineState((prev) => updateCharacterExpressionInState(prev, charId, expression));
  }, []);

  const hideCharacter = useCallback((slotOrCharId: string, anim: AnimType = "fade") => {
    if (!slotOrCharId) return;
    setEngineState((prev) => removeCharacterFromState(prev, slotOrCharId, anim));
  }, []);

  const clearCharacters = useCallback((anim: AnimType = "fade") => {
    setEngineState((prev) => clearCharactersFromState(prev, anim));
  }, []);

  const triggerFx = useCallback(
    (effect: FxEffectType, intensity: FxIntensity = "normal", duration?: number) => {
      setEngineState((prev) =>
        triggerInstantFxOnState(prev, {
          effect,
          intensity,
          duration
        })
      );
    },
    []
  );

  const setOverlay = useCallback((action: OverlayAction, id?: OverlayId) => {
    setEngineState((prev) => ({
      ...prev,
      activeOverlays: applyOverlayActionToList(prev.activeOverlays, action, id)
    }));
  }, []);

  const setFilter = useCallback((preset: FilterPreset, duration = 400) => {
    setEngineState((prev) => ({
      ...prev,
      activeFilter: { preset, duration }
    }));
  }, []);

  const setCamera = useCallback((patch: Partial<CameraState> & { reset?: boolean }) => {
    setEngineState((prev) => {
      if (patch.reset) {
        return {
          ...prev,
          camera: {
            ...DEFAULT_CAMERA_STATE,
            duration: patch.duration ?? DEFAULT_CAMERA_STATE.duration
          }
        };
      }
      return {
        ...prev,
        camera: {
          zoom: patch.zoom ?? prev.camera.zoom,
          focus: patch.focus ?? prev.camera.focus,
          panX: patch.panX ?? prev.camera.panX,
          panY: patch.panY ?? prev.camera.panY,
          duration: patch.duration ?? 650
        }
      };
    });
  }, []);

  const advanceAfterLine = useCallback(() => {
    setEngineState((prev) =>
      advanceEngineAfterSay(prev, storyData, CHARACTERS_DATA, CUTSCENES_DATA)
    );
  }, [storyData]);

  const advanceAfterWait = useCallback(() => {
    setEngineState((prev) =>
      advanceEngineAfterTimedStep(prev, "wait", storyData, CHARACTERS_DATA, CUTSCENES_DATA)
    );
  }, [storyData]);

  const advanceAfterTitleCard = useCallback(() => {
    setEngineState((prev) =>
      advanceEngineAfterTimedStep(prev, "titleCard", storyData, CHARACTERS_DATA, CUTSCENES_DATA)
    );
  }, [storyData]);

  const advanceAfterCutscene = useCallback(() => {
    setEngineState((prev) =>
      advanceEngineAfterTimedStep(prev, "cutscene", storyData, CHARACTERS_DATA, CUTSCENES_DATA)
    );
  }, [storyData]);

  const selectChoice = useCallback(
    (option: ActiveChoiceOption) => {
      setEngineState((prev) =>
        selectEngineChoice(prev, option, storyData, CHARACTERS_DATA, CUTSCENES_DATA)
      );
    },
    [storyData]
  );

  const jumpToScene = useCallback(
    (sceneId: string) => {
      setEngineState((prev) =>
        jumpEngineToScene(prev, sceneId, storyData, CHARACTERS_DATA, CUTSCENES_DATA)
      );
    },
    [storyData]
  );

  const restartStory = useCallback(() => {
    setEngineState(createInitialEngineState(storyData, CHARACTERS_DATA, undefined, CUTSCENES_DATA));
  }, [storyData]);

  const startStoryAtScene = useCallback(
    (sceneId: string) => {
      setEngineState(createInitialEngineState(storyData, CHARACTERS_DATA, sceneId, CUTSCENES_DATA));
    },
    [storyData]
  );

  const restoreState = useCallback((savedState: EngineState) => {
    setEngineState(normalizeEngineState(savedState));
  }, []);

  // Em modo dev, mantém window.Stage e window.Engine acessíveis no Console (F12)
  useEffect(() => {
    if (!import.meta.env.DEV) return;

    window.Stage = {
      setBackground,
      showCharacter,
      setCharacterExpression,
      hideCharacter,
      clearCharacters,
      triggerFx,
      setOverlay,
      setFilter,
      setCamera,
      getState: () => ({
        background: stateRef.current.background,
        characters: { ...stateRef.current.characters },
        activeOverlays: [...stateRef.current.activeOverlays],
        activeFilter: { ...stateRef.current.activeFilter },
        camera: { ...stateRef.current.camera }
      })
    };

    window.Engine = {
      restart: restartStory,
      jumpToScene,
      getVar: (path: string) => readNestedVar(stateRef.current.vars, path),
      setVar: (path: string, val: unknown, op: SetOp = "=") => {
        setEngineState((prev) => {
          const nextVars = cloneSerializable(prev.vars);
          writeNestedVar(nextVars, path, val, op);
          return { ...prev, vars: nextVars };
        });
      },
      getState: () => cloneSerializable(stateRef.current)
    };
  }, [
    setBackground,
    showCharacter,
    setCharacterExpression,
    hideCharacter,
    clearCharacters,
    triggerFx,
    setOverlay,
    setFilter,
    setCamera,
    restartStory,
    jumpToScene
  ]);

  return {
    engineState,
    currentScene: engineState.currentScene,
    waitingType: engineState.waitingType,
    background: engineState.background,
    bgmOverride: engineState.bgmOverride,
    characters: engineState.characters,
    lastExitAnims: engineState.exitAnims,
    dialogueLine: engineState.dialogueLine,
    choiceMenu: engineState.choiceMenu,
    activeWait: engineState.activeWait,
    activeTitleCard: engineState.activeTitleCard,
    activeCutsceneId: engineState.activeCutsceneId,
    activeCg: engineState.activeCg,
    activeOverlays: engineState.activeOverlays,
    activeFilter: engineState.activeFilter,
    camera: engineState.camera,
    affectionEvents: engineState.affectionEvents,
    sfxEvents: engineState.sfxEvents,
    fxEvents: engineState.fxEvents,
    noticeEvents: engineState.noticeEvents,
    history: engineState.history,
    vars: engineState.vars,
    setBackground,
    showCharacter,
    setCharacterExpression,
    hideCharacter,
    clearCharacters,
    triggerFx,
    setOverlay,
    setFilter,
    setCamera,
    advanceAfterLine,
    advanceAfterWait,
    advanceAfterTitleCard,
    advanceAfterCutscene,
    selectChoice,
    restartStory,
    startStoryAtScene,
    restoreState,
    jumpToScene
  };
}
