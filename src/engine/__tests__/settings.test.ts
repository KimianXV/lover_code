import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  SETTINGS_STORAGE_KEY,
  fontSizeToScale,
  loadSettings,
  normalizeSettings,
  saveSettings,
  textSpeedToMs,
  type GameSettings
} from "@/engine/settings";

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    }
  };
}

describe("Persistência e normalização de Configurações e Acessibilidade (Etapas 7 e 10.6)", () => {
  it("retorna padrões quando o storage está vazio ou inválido", () => {
    const storage = createMemoryStorage();
    expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS);

    storage.setItem(SETTINGS_STORAGE_KEY, "{json-invalido");
    expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS);
  });

  it("salva e recarrega configurações completas incluindo opções de acessibilidade", () => {
    const storage = createMemoryStorage();
    const custom: GameSettings = {
      textSpeed: "rapido",
      bgmVolume: 35,
      sfxVolume: 90,
      voiceVolume: 50,
      fullscreen: true,
      reduceMotion: true,
      disableFlashes: true,
      shakeIntensity: "subtle",
      fontSize: "grande",
      dialogueOpacity: 75
    };

    saveSettings(custom, storage);
    expect(loadSettings(storage)).toEqual(custom);

    const clamped = normalizeSettings({
      textSpeed: "invalido",
      bgmVolume: 150,
      sfxVolume: -20,
      voiceVolume: 140,
      fullscreen: 0,
      reduceMotion: 1,
      disableFlashes: 0,
      shakeIntensity: "extremo",
      fontSize: "gigante",
      dialogueOpacity: 10
    });

    expect(clamped).toEqual({
      textSpeed: "normal",
      bgmVolume: 100,
      sfxVolume: 0,
      voiceVolume: 100,
      fullscreen: false,
      reduceMotion: true,
      disableFlashes: false,
      shakeIntensity: "normal",
      fontSize: "medio",
      dialogueOpacity: 40
    });
  });

  it("mapeia presets de velocidade do texto e tamanho de fonte para escalas coerentes", () => {
    expect(textSpeedToMs("lento")).toBeGreaterThan(textSpeedToMs("normal"));
    expect(textSpeedToMs("normal")).toBeGreaterThan(textSpeedToMs("rapido"));
    expect(textSpeedToMs("instantaneo")).toBe(0);

    expect(fontSizeToScale("grande")).toBeGreaterThan(fontSizeToScale("medio"));
    expect(fontSizeToScale("medio")).toBeGreaterThan(fontSizeToScale("pequeno"));
  });
});
