export type TextSpeedPreset = "lento" | "normal" | "rapido" | "instantaneo";

export interface GameSettings {
  textSpeed: TextSpeedPreset;
  bgmVolume: number; // 0 a 100
  sfxVolume: number; // 0 a 100
  voiceVolume: number; // 0 a 100 (Etapa 10.2: blips de voz por personagem)
  fullscreen: boolean;
}

export const SETTINGS_STORAGE_KEY = "loverCode.settings.v1";
export const AUTOSAVE_STORAGE_KEY = "loverCode.autosave.v1";

export const DEFAULT_SETTINGS: GameSettings = {
  textSpeed: "normal",
  bgmVolume: 70,
  sfxVolume: 80,
  voiceVolume: 65,
  fullscreen: false
};

const VALID_SPEEDS: readonly TextSpeedPreset[] = ["lento", "normal", "rapido", "instantaneo"];

export function clampVolume(value: unknown, fallback: number): number {
  if (value === undefined || value === null) return fallback;
  const num = Number(value);
  if (Number.isNaN(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function normalizeSettings(raw: unknown): GameSettings {
  if (raw === null || typeof raw !== "object") {
    return { ...DEFAULT_SETTINGS };
  }

  const obj = raw as Record<string, unknown>;
  const speedCandidate = obj.textSpeed;
  const textSpeed: TextSpeedPreset = VALID_SPEEDS.includes(speedCandidate as TextSpeedPreset)
    ? (speedCandidate as TextSpeedPreset)
    : DEFAULT_SETTINGS.textSpeed;

  return {
    textSpeed,
    bgmVolume: clampVolume(obj.bgmVolume, DEFAULT_SETTINGS.bgmVolume),
    sfxVolume: clampVolume(obj.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
    voiceVolume: clampVolume(obj.voiceVolume, DEFAULT_SETTINGS.voiceVolume),
    fullscreen: Boolean(obj.fullscreen)
  };
}

/**
 * Converte o preset de velocidade em milissegundos por caractere para o DialogueBox.
 */
export function textSpeedToMs(speed: TextSpeedPreset): number {
  switch (speed) {
    case "lento":
      return 52;
    case "normal":
      return 28;
    case "rapido":
      return 12;
    case "instantaneo":
      return 0;
  }
}

export function loadSettings(storage?: Pick<Storage, "getItem">): GameSettings {
  const targetStorage =
    storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!targetStorage) {
    return { ...DEFAULT_SETTINGS };
  }

  try {
    const raw = targetStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return normalizeSettings(JSON.parse(raw) as unknown);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(
  settings: GameSettings,
  storage?: Pick<Storage, "setItem">
): void {
  const targetStorage =
    storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!targetStorage) return;

  try {
    targetStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (err) {
    console.warn("Não foi possível salvar configurações no localStorage:", err);
  }
}
