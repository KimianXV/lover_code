import {
  cloneSerializable,
  normalizeEngineState,
  readNestedVar,
  type EngineState
} from "./interpreter";
import { stripRichTextTags } from "./richText";

export const SAVE_FORMAT_VERSION = 1;
export const SAVE_SLOTS_COUNT = 4; // Slots manuais 1..4 ("3+ slots")
export const AUTOSAVE_SLOT_ID = 0;

export const SAVE_SLOTS_STORAGE_KEY = "loverCode.saves.v1";
export const READ_LINES_STORAGE_KEY = "loverCode.readLines.v1";
export const UNLOCKED_CGS_STORAGE_KEY = "loverCode.unlockedCgs.v1";

export interface SaveSlotRecord {
  saveVersion: number;
  slotId: number; // 0 = Autosave, 1..4 = Slots manuais
  savedAt: string; // ISO string
  sceneId: string | null;
  speakerPreview: string;
  textPreview: string;
  background: string;
  affectionSummary: {
    html: number;
    js: number;
  };
  engineState: EngineState;
}

export type SaveSlotsMap = Record<string, SaveSlotRecord>;

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function getDefaultStorage(storage?: StorageLike): StorageLike | undefined {
  if (storage) return storage;
  return typeof window !== "undefined" ? window.localStorage : undefined;
}

export function buildSaveRecord(slotId: number, state: EngineState, now = new Date()): SaveSlotRecord {
  let speaker = "Narração";
  let rawText = "";

  if (state.waitingType === "choice") {
    speaker = "Escolha";
    rawText = state.choiceMenu?.prompt || "Aguardando decisão...";
  } else if (state.waitingType === "cutscene") {
    speaker = "Cutscene";
    rawText = state.activeCutsceneId || "Sequência cinematográfica";
  } else if (state.waitingType === "titleCard") {
    speaker = state.activeTitleCard?.title || "Capítulo";
    rawText = state.activeTitleCard?.subtitle || "";
  } else if (state.waitingType === "wait") {
    speaker = "Cena";
    rawText = state.dialogueLine?.text || "...";
  } else {
    speaker = state.dialogueLine?.speaker || "Narração";
    rawText = state.dialogueLine?.text || "";
  }

  const cleanRawText = stripRichTextTags(rawText);
  const textPreview =
    cleanRawText.length > 90 ? `${cleanRawText.slice(0, 87)}...` : cleanRawText;

  return {
    saveVersion: SAVE_FORMAT_VERSION,
    slotId,
    savedAt: now.toISOString(),
    sceneId: state.currentScene,
    speakerPreview: speaker,
    textPreview,
    background: state.background || "none",
    affectionSummary: {
      html: Number(readNestedVar(state.vars, "affection.html")) || 0,
      js: Number(readNestedVar(state.vars, "affection.js")) || 0
    },
    engineState: cloneSerializable(state)
  };
}

function isValidSaveRecord(candidate: unknown): candidate is SaveSlotRecord {
  if (candidate === null || typeof candidate !== "object") return false;
  const rec = candidate as Record<string, unknown>;
  if (rec.saveVersion !== SAVE_FORMAT_VERSION) return false;
  if (typeof rec.slotId !== "number" || typeof rec.savedAt !== "string") return false;
  if (rec.engineState === null || typeof rec.engineState !== "object") return false;
  const eng = rec.engineState as Record<string, unknown>;
  return Array.isArray(eng.executionStack) && typeof eng.vars === "object";
}

export function loadAllSaves(storage?: StorageLike): SaveSlotsMap {
  const target = getDefaultStorage(storage);
  if (!target) return {};

  try {
    const raw = target.getItem(SAVE_SLOTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const validMap: SaveSlotsMap = {};
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (isValidSaveRecord(val)) {
        validMap[key] = {
          ...val,
          engineState: normalizeEngineState(val.engineState)
        };
      }
    }
    return validMap;
  } catch {
    return {};
  }
}

function persistSavesMap(map: SaveSlotsMap, storage?: StorageLike): void {
  const target = getDefaultStorage(storage);
  if (!target) return;

  try {
    target.setItem(SAVE_SLOTS_STORAGE_KEY, JSON.stringify(map));
  } catch (err) {
    console.warn("Não foi possível gravar slots de save no localStorage:", err);
  }
}

export function saveToSlot(
  slotId: number,
  state: EngineState,
  storage?: StorageLike,
  now = new Date()
): SaveSlotsMap {
  const current = loadAllSaves(storage);
  const record = buildSaveRecord(slotId, state, now);
  const next: SaveSlotsMap = {
    ...current,
    [String(slotId)]: record
  };
  persistSavesMap(next, storage);
  return next;
}

export function loadFromSlot(slotId: number, storage?: StorageLike): SaveSlotRecord | null {
  const current = loadAllSaves(storage);
  return current[String(slotId)] ?? null;
}

export function deleteSaveSlot(slotId: number, storage?: StorageLike): SaveSlotsMap {
  const current = loadAllSaves(storage);
  const next: SaveSlotsMap = { ...current };
  delete next[String(slotId)];
  persistSavesMap(next, storage);
  return next;
}

/**
 * Retorna o save mais recente (entre Autosave e Slots 1..N) para o botão "Continuar".
 */
export function getMostRecentSave(savesMap: SaveSlotsMap): SaveSlotRecord | null {
  const records = Object.values(savesMap);
  if (records.length === 0) return null;

  return records.reduce((latest, item) =>
    item.savedAt > latest.savedAt ? item : latest
  );
}

// ============================================================================
// Rastreamento persistente de falas já lidas (para o modo Pular / Skip)
// ============================================================================
export function loadReadLines(storage?: StorageLike): Set<string> {
  const target = getDefaultStorage(storage);
  if (!target) return new Set();

  try {
    const raw = target.getItem(READ_LINES_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === "string"));
  } catch {
    return new Set();
  }
}

export function saveReadLines(readSet: Set<string>, storage?: StorageLike): void {
  const target = getDefaultStorage(storage);
  if (!target) return;

  try {
    target.setItem(READ_LINES_STORAGE_KEY, JSON.stringify([...readSet]));
  } catch {
    // Ignora falhas de quota
  }
}

// ============================================================================
// Rastreamento global de CGs desbloqueadas (independente dos slots de save)
// ============================================================================
export function loadUnlockedCgs(storage?: StorageLike): Set<string> {
  const target = getDefaultStorage(storage);
  if (!target) return new Set();

  try {
    const raw = target.getItem(UNLOCKED_CGS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === "string"));
  } catch {
    return new Set();
  }
}

export function unlockCgIds(
  ids: string | string[],
  storage?: StorageLike
): Set<string> {
  const current = loadUnlockedCgs(storage);
  const list = Array.isArray(ids) ? ids : [ids];
  let changed = false;

  for (const id of list) {
    if (id && !current.has(id)) {
      current.add(id);
      changed = true;
    }
  }

  if (changed) {
    const target = getDefaultStorage(storage);
    if (target) {
      try {
        target.setItem(UNLOCKED_CGS_STORAGE_KEY, JSON.stringify([...current]));
      } catch {
        // Ignora falhas de quota
      }
    }
  }

  return current;
}

/**
 * Calcula atraso de leitura automática (modo Auto) proporcional ao tamanho da fala.
 */
export function computeAutoAdvanceDelayMs(text: string): number {
  const len = stripRichTextTags(text).trim().length;
  return Math.min(3600, Math.max(1250, len * 36));
}
