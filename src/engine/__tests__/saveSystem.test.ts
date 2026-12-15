import { describe, expect, it } from "vitest";
import { CHARACTERS_DATA } from "@/data";
import {
  advanceEngineAfterSay,
  createInitialEngineState,
  readNestedVar
} from "@/engine/interpreter";
import {
  QUICKSAVE_SLOT_ID,
  SAVE_SLOTS_STORAGE_KEY,
  deleteSaveSlot,
  getMostRecentSave,
  loadAllSaves,
  loadFromSlot,
  loadReadLines,
  loadStoryCompletedOnce,
  loadUnlockedCgs,
  loadUnlockedProfiles,
  markStoryCompletedOnce,
  saveReadLines,
  saveToSlot,
  unlockCgIds,
  unlockProfileIds
} from "@/engine/saveSystem";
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

const SAMPLE_STORY: StoryData = {
  startScene: "cap1",
  initialVars: { affection: { html: 0, js: 0 } },
  scenes: {
    cap1: [
      { type: "bg", bg: "cafe" },
      { type: "show", char: "css", slot: "center", expression: "feliz" },
      { type: "set", var: "affection.html", value: 2 },
      { type: "say", char: "css", text: "Primeira fala" },
      { type: "say", char: "css", text: "Segunda fala após carregar save" }
    ]
  }
};

describe("Sistema de Save/Load, Backlog e Linhas Lidas (Etapa 8)", () => {
  it("salva no slot, recarrega do storage e continua exatamente do mesmo ponto", () => {
    const storage = createMemoryStorage();

    // Avança até a primeira fala
    const stateBeforeSave = createInitialEngineState(SAMPLE_STORY, CHARACTERS_DATA);
    expect(stateBeforeSave.dialogueLine?.text).toBe("Primeira fala");
    expect(stateBeforeSave.history).toHaveLength(1);

    // Salva no Slot 2
    saveToSlot(2, stateBeforeSave, storage, new Date("2026-12-04T10:00:00Z"));

    // Simula recarregamento da página lendo direto do storage
    const loadedRecord = loadFromSlot(2, storage);
    expect(loadedRecord).not.toBeNull();
    expect(loadedRecord?.background).toBe("cafe");
    expect(loadedRecord?.affectionSummary.html).toBe(2);

    // Continua a partir do estado restaurado e confirma que vai para a segunda fala
    const nextState = advanceEngineAfterSay(
      loadedRecord!.engineState,
      SAMPLE_STORY,
      CHARACTERS_DATA
    );
    expect(nextState.dialogueLine?.text).toBe("Segunda fala após carregar save");
    expect(readNestedVar(nextState.vars, "affection.html")).toBe(2);
    expect(nextState.characters.center?.id).toBe("css");
    expect(nextState.history).toHaveLength(2);
  });

  it("gerencia múltiplos slots, identifica o mais recente e ignora versões incompatíveis", () => {
    const storage = createMemoryStorage();
    const state = createInitialEngineState(SAMPLE_STORY, CHARACTERS_DATA);

    saveToSlot(1, state, storage, new Date("2026-12-04T09:00:00Z"));
    const mapAfter3 = saveToSlot(3, state, storage, new Date("2026-12-04T11:30:00Z"));

    expect(getMostRecentSave(mapAfter3)?.slotId).toBe(3);

    const afterDelete = deleteSaveSlot(3, storage);
    expect(afterDelete["3"]).toBeUndefined();
    expect(getMostRecentSave(afterDelete)?.slotId).toBe(1);

    // Versão antiga/inválida deve ser descartada com segurança
    storage.setItem(
      SAVE_SLOTS_STORAGE_KEY,
      JSON.stringify({ "1": { saveVersion: 999, slotId: 1 } })
    );
    expect(loadAllSaves(storage)).toEqual({});
  });

  it("persiste conjunto de lineKeys já lidas para o modo Skip", () => {
    const storage = createMemoryStorage();
    const set = new Set(["scene:cap1#3", "scene:cap1#4"]);
    saveReadLines(set, storage);

    const restored = loadReadLines(storage);
    expect(restored.has("scene:cap1#3")).toBe(true);
    expect(restored.has("scene:cap1#99")).toBe(false);
  });

  it("persiste CGs desbloqueadas na Galeria independentemente dos slots de save", () => {
    const storage = createMemoryStorage();
    expect(loadUnlockedCgs(storage).size).toBe(0);

    unlockCgIds("sonho_cascata", storage);
    unlockCgIds(["expresso_deploy", "compilacao_equipe"], storage);
    deleteSaveSlot(1, storage);

    const unlocked = loadUnlockedCgs(storage);
    expect(unlocked.has("sonho_cascata")).toBe(true);
    expect(unlocked.has("expresso_deploy")).toBe(true);
    expect(unlocked.has("compilacao_equipe")).toBe(true);
  });

  it("suporta Quick Save (F5/F9), desbloqueio de Perfis e conclusão da história (Etapa 10.5)", () => {
    const storage = createMemoryStorage();
    const state = createInitialEngineState(SAMPLE_STORY, CHARACTERS_DATA);

    saveToSlot(QUICKSAVE_SLOT_ID, state, storage, new Date("2026-12-15T12:00:00Z"));
    const quickLoaded = loadFromSlot(QUICKSAVE_SLOT_ID, storage);
    expect(quickLoaded).not.toBeNull();
    expect(quickLoaded?.slotId).toBe(QUICKSAVE_SLOT_ID);

    // Criss começa liberada; Heather e Jared liberam conforme avançam
    expect(loadUnlockedProfiles(storage).has("css")).toBe(true);
    expect(loadUnlockedProfiles(storage).has("js")).toBe(false);
    unlockProfileIds(["html", "js"], storage);
    expect(loadUnlockedProfiles(storage).has("js")).toBe(true);

    expect(loadStoryCompletedOnce(storage)).toBe(false);
    markStoryCompletedOnce(storage);
    expect(loadStoryCompletedOnce(storage)).toBe(true);
  });
});
