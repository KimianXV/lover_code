import { describe, expect, it } from "vitest";
import { CHARACTERS_DATA, CUTSCENES_DATA } from "@/data";
import {
  advanceEngineAfterSay,
  advanceEngineAfterTimedStep,
  createInitialEngineState,
  normalizeEngineState,
  type EngineState
} from "@/engine/interpreter";
import { loadFromSlot, saveToSlot } from "@/engine/saveSystem";
import type { StoryData } from "@/schemas/storySchema";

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

describe("Etapa 10.6 — Comandos fx, overlay, filter, camera, wait, cutscene, cg e Save/Load", () => {
  it("gerencia overlays (start sem duplicar, stop individual e clear total) e filtros", () => {
    const story: StoryData = {
      startScene: "teste_overlays",
      initialVars: {},
      scenes: {
        teste_overlays: [
          { type: "bg", bg: "loft" },
          { type: "overlay", id: "dataRain", action: "start" },
          { type: "overlay", id: "dataRain", action: "start" },
          { type: "overlay", id: "scanlines", action: "start" },
          { type: "filter", preset: "grayscale", duration: 350 },
          { type: "say", text: "Passo 1" },
          { type: "overlay", id: "dataRain", action: "stop" },
          { type: "filter", preset: "warm", duration: 600 },
          { type: "say", text: "Passo 2" },
          { type: "overlay", action: "clear" },
          { type: "filter", preset: "none" },
          { type: "say", text: "Passo 3" }
        ]
      }
    };

    let state = createInitialEngineState(story, CHARACTERS_DATA, undefined, CUTSCENES_DATA);
    expect(state.activeOverlays).toEqual(["dataRain", "scanlines"]);
    expect(state.activeFilter).toEqual({ preset: "grayscale", duration: 350 });

    state = advanceEngineAfterSay(state, story, CHARACTERS_DATA, CUTSCENES_DATA);
    expect(state.activeOverlays).toEqual(["scanlines"]);
    expect(state.activeFilter).toEqual({ preset: "warm", duration: 600 });

    state = advanceEngineAfterSay(state, story, CHARACTERS_DATA, CUTSCENES_DATA);
    expect(state.activeOverlays).toEqual([]);
    expect(state.activeFilter.preset).toBe("none");
  });

  it("executa fx, camera (zoom/pan/reset), wait, titleCard, cutscene e cg (imagem e cssScene)", () => {
    const story: StoryData = {
      startScene: "teste_completo",
      initialVars: { cap: 2 },
      scenes: {
        teste_completo: [
          { type: "bg", bg: "station" },
          { type: "fx", effect: "flash", intensity: "strong", duration: 420, color: "#ff6fa5" },
          { type: "camera", zoom: 1.3, focus: "left", panX: 4, panY: -2, duration: 500 },
          { type: "titleCard", title: "Capítulo {cap}", subtitle: "Teste", duration: 1200 },
          { type: "wait", ms: 650 },
          { type: "cutscene", id: "trem_deploy" },
          { type: "cg", id: "manta_important" },
          { type: "say", text: "CG procedural em CSS visível" },
          { type: "cg", action: "hide" },
          { type: "camera", reset: true, duration: 400 },
          { type: "say", text: "CG ocultada manualmente e câmera resetada" }
        ]
      }
    };

    let state = createInitialEngineState(story, CHARACTERS_DATA, undefined, CUTSCENES_DATA);

    // Pausou no titleCard já tendo disparado fx e camera
    expect(state.fxEvents).toHaveLength(1);
    expect(state.fxEvents[0]).toMatchObject({
      effect: "flash",
      intensity: "strong",
      duration: 420,
      color: "#ff6fa5"
    });
    expect(state.camera).toEqual({
      zoom: 1.3,
      focus: "left",
      panX: 4,
      panY: -2,
      duration: 500
    });
    expect(state.waitingType).toBe("titleCard");
    expect(state.activeTitleCard?.title).toBe("Capítulo 2");

    // Avança titleCard -> wait
    state = advanceEngineAfterTimedStep(
      state,
      "titleCard",
      story,
      CHARACTERS_DATA,
      CUTSCENES_DATA
    );
    expect(state.waitingType).toBe("wait");
    expect(state.activeWait?.ms).toBe(650);

    // Avança wait -> cutscene
    state = advanceEngineAfterTimedStep(state, "wait", story, CHARACTERS_DATA, CUTSCENES_DATA);
    expect(state.waitingType).toBe("cutscene");
    expect(state.activeCutsceneId).toBe("trem_deploy");

    // Avança cutscene -> cg + say
    state = advanceEngineAfterTimedStep(state, "cutscene", story, CHARACTERS_DATA, CUTSCENES_DATA);
    expect(state.waitingType).toBe("say");
    expect(state.activeCg?.id).toBe("manta_important");
    expect(state.activeCg?.cssScene).toBe("blanket_important");

    // Avança say -> cg hide + camera reset
    state = advanceEngineAfterSay(state, story, CHARACTERS_DATA, CUTSCENES_DATA);
    expect(state.activeCg).toBeNull();
    expect(state.camera).toEqual({
      zoom: 1,
      focus: "center",
      panX: 0,
      panY: 0,
      duration: 400
    });
  });

  it("persiste overlays, filtro, câmera, CG e spriteFx no Save/Load e normaliza saves legados", () => {
    const storage = createMemoryStorage();
    const story: StoryData = {
      startScene: "cena_persistencia",
      initialVars: { affection: { html: 3, js: 2 } },
      scenes: {
        cena_persistencia: [
          { type: "bg", bg: "dream" },
          { type: "overlay", id: "geoShapes", action: "start" },
          { type: "overlay", id: "sparkles", action: "start" },
          { type: "filter", preset: "dream", duration: 600 },
          { type: "camera", zoom: 1.22, focus: "center", duration: 700 },
          {
            type: "show",
            char: "css",
            slot: "center",
            expression: "corado",
            spriteFx: "floatHat"
          },
          { type: "say", char: "css", text: "Flutuando no sonho..." }
        ]
      }
    };

    const activeState = createInitialEngineState(
      story,
      CHARACTERS_DATA,
      undefined,
      CUTSCENES_DATA
    );
    saveToSlot(3, activeState, storage, new Date("2026-12-15T20:00:00Z"));

    const loaded = loadFromSlot(3, storage);
    expect(loaded).not.toBeNull();
    expect(loaded!.engineState.activeOverlays).toEqual(["geoShapes", "sparkles"]);
    expect(loaded!.engineState.activeFilter).toEqual({ preset: "dream", duration: 600 });
    expect(loaded!.engineState.camera.zoom).toBe(1.22);
    expect(loaded!.engineState.characters.center?.spriteFx).toBe("floatHat");

    // Simula um objeto de save legado (anterior à Etapa 10.1) sem propriedades de VFX
    const legacyRaw = {
      currentScene: "cena_persistencia",
      executionStack: [],
      vars: {},
      background: "rural",
      waitingType: "say",
      dialogueLine: null,
      choiceMenu: null
    } as unknown as EngineState;

    const normalized = normalizeEngineState(legacyRaw);
    expect(normalized.activeOverlays).toEqual([]);
    expect(normalized.activeFilter.preset).toBe("none");
    expect(normalized.camera.zoom).toBe(1);
    expect(normalized.fxEvents).toEqual([]);
    expect(normalized.noticeEvents).toEqual([]);
  });
});
