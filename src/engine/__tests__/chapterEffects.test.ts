import { describe, expect, it } from "vitest";
import { CHARACTERS_DATA, CUTSCENES_DATA, STORY_DATA } from "@/data";
import {
  advanceEngineAfterSay,
  advanceEngineAfterTimedStep,
  createInitialEngineState,
  jumpEngineToScene,
  selectEngineChoice,
  type EngineState
} from "@/engine/interpreter";
import { loadFromSlot, saveToSlot } from "@/engine/saveSystem";

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    }
  };
}

function stepOnce(state: EngineState, choiceIdx = 0): EngineState {
  if (state.waitingType === "say") {
    return advanceEngineAfterSay(state, STORY_DATA, CHARACTERS_DATA, CUTSCENES_DATA);
  }
  if (
    state.waitingType === "wait" ||
    state.waitingType === "titleCard" ||
    state.waitingType === "cutscene"
  ) {
    return advanceEngineAfterTimedStep(
      state,
      state.waitingType,
      STORY_DATA,
      CHARACTERS_DATA,
      CUTSCENES_DATA
    );
  }
  if (state.waitingType === "choice" && state.choiceMenu) {
    const opt = state.choiceMenu.options[choiceIdx] ?? state.choiceMenu.options[0];
    return selectEngineChoice(state, opt, STORY_DATA, CHARACTERS_DATA, CUTSCENES_DATA);
  }
  return state;
}

describe("Etapa 10.4 — Efeitos nos momentos da história e Save/Load com VFX ativos", () => {
  it("executa Prólogo, Capítulo 1 e Capítulo 2 de ponta a ponta acionando VFX, spriteFx e cutscenes", () => {
    let state = createInitialEngineState(STORY_DATA, CHARACTERS_DATA, undefined, CUTSCENES_DATA);

    let sawDreamFilter = false;
    let sawFloatHat = false;
    let sawBlurWake = false;
    let sawRequestStreaks = false;
    let sawDeepBlush = false;
    let sawDataRain = false;
    let sawAlertStrobe = false;
    let sawCompileCutscene = false;

    let steps = 0;
    while (state.waitingType !== null && steps < 250) {
      steps += 1;

      if (state.activeFilter.preset === "dream" && state.activeOverlays.includes("geoShapes")) {
        sawDreamFilter = true;
      }
      if (state.characters.center?.spriteFx === "floatHat") {
        sawFloatHat = true;
      }
      if (state.activeFilter.preset === "blur" && state.activeCg?.id === "despertar_visao") {
        sawBlurWake = true;
      }
      if (state.activeOverlays.includes("requestStreaks")) {
        sawRequestStreaks = true;
      }
      if (state.characters.center?.spriteFx === "deepBlush") {
        sawDeepBlush = true;
      }
      if (state.activeOverlays.includes("dataRain")) {
        sawDataRain = true;
      }
      if (
        state.activeOverlays.includes("alertStrobe") &&
        state.activeOverlays.includes("scanlines")
      ) {
        sawAlertStrobe = true;
      }
      if (
        state.waitingType === "cutscene" &&
        state.activeCutsceneId?.startsWith("compilacao_conjunta_")
      ) {
        sawCompileCutscene = true;
      }

      state = stepOnce(state, 0);
    }

    expect(state.waitingType).toBeNull();
    expect(state.currentScene).toBe("cap2_encerramento");
    expect(sawDreamFilter).toBe(true);
    expect(sawFloatHat).toBe(true);
    expect(sawBlurWake).toBe(true);
    expect(sawRequestStreaks).toBe(true);
    expect(sawDeepBlush).toBe(true);
    expect(sawDataRain).toBe(true);
    expect(sawAlertStrobe).toBe(true);
    expect(sawCompileCutscene).toBe(true);
  });

  it("salva e restaura overlays, filtro, câmera e spriteFx no meio de uma cena ativa", () => {
    const storage = createMemoryStorage();
    let state = createInitialEngineState(STORY_DATA, CHARACTERS_DATA, undefined, CUTSCENES_DATA);

    // Pula para cap2_colapso (onde alertStrobe + scanlines ficam ativos) e avança até o zoom em Criss
    state = jumpEngineToScene(state, "cap2_colapso", STORY_DATA, CHARACTERS_DATA, CUTSCENES_DATA);
    while (state.waitingType !== null && state.camera.zoom === 1) {
      state = stepOnce(state);
    }

    expect(state.activeOverlays).toEqual(expect.arrayContaining(["alertStrobe", "scanlines"]));
    expect(state.camera.zoom).toBeGreaterThan(1);
    expect(state.camera.focus).toBe("center");

    saveToSlot(1, state, storage);
    const loaded = loadFromSlot(1, storage);
    expect(loaded).not.toBeNull();

    const restored = loaded!.engineState;
    expect(restored.activeOverlays).toEqual(expect.arrayContaining(["alertStrobe", "scanlines"]));
    expect(restored.camera.zoom).toBe(state.camera.zoom);
    expect(restored.camera.focus).toBe("center");
    expect(restored.dialogueLine?.text).toBe(state.dialogueLine?.text);

    // Continua jogando normalmente após carregar o save
    const afterLoad = stepOnce(restored);
    expect(afterLoad.waitingType).toBe("choice");
    expect(afterLoad.camera.zoom).toBe(1);
  });
});
