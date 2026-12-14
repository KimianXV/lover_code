import { useCallback, useEffect, useRef, useState } from "react";
import { CHARACTERS_DATA } from "@/data";
import type { AnimType, SetOp, SlotId, StoryData } from "@/schemas/storySchema";
import {
  advanceEngineAfterSay,
  clearCharactersFromState,
  cloneSerializable,
  createInitialEngineState,
  jumpEngineToScene,
  placeCharacterOnState,
  readNestedVar,
  removeCharacterFromState,
  selectEngineChoice,
  updateCharacterExpressionInState,
  writeNestedVar,
  type ActiveChoiceOption,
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
      getState: () => {
        background: string;
        characters: EngineState["characters"];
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
    createInitialEngineState(storyData, CHARACTERS_DATA)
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

  const advanceAfterLine = useCallback(() => {
    setEngineState((prev) => advanceEngineAfterSay(prev, storyData, CHARACTERS_DATA));
  }, [storyData]);

  const selectChoice = useCallback(
    (option: ActiveChoiceOption) => {
      setEngineState((prev) => selectEngineChoice(prev, option, storyData, CHARACTERS_DATA));
    },
    [storyData]
  );

  const jumpToScene = useCallback(
    (sceneId: string) => {
      setEngineState((prev) => jumpEngineToScene(prev, sceneId, storyData, CHARACTERS_DATA));
    },
    [storyData]
  );

  const restartStory = useCallback(() => {
    setEngineState(createInitialEngineState(storyData, CHARACTERS_DATA));
  }, [storyData]);

  const restoreState = useCallback((savedState: EngineState) => {
    setEngineState(cloneSerializable(savedState));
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
      getState: () => ({
        background: stateRef.current.background,
        characters: { ...stateRef.current.characters }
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
    restartStory,
    jumpToScene
  ]);

  return {
    engineState,
    currentScene: engineState.currentScene,
    background: engineState.background,
    bgmOverride: engineState.bgmOverride,
    characters: engineState.characters,
    lastExitAnims: engineState.exitAnims,
    dialogueLine: engineState.dialogueLine,
    choiceMenu: engineState.choiceMenu,
    affectionEvents: engineState.affectionEvents,
    sfxEvents: engineState.sfxEvents,
    history: engineState.history,
    vars: engineState.vars,
    setBackground,
    showCharacter,
    setCharacterExpression,
    hideCharacter,
    clearCharacters,
    advanceAfterLine,
    selectChoice,
    restartStory,
    restoreState,
    jumpToScene
  };
}
