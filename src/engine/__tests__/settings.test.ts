import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  SETTINGS_STORAGE_KEY,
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

describe("Persistência e normalização de Configurações (Etapa 7)", () => {
  it("retorna padrões quando o storage está vazio ou inválido", () => {
    const storage = createMemoryStorage();
    expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS);

    storage.setItem(SETTINGS_STORAGE_KEY, "{json-invalido");
    expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS);
  });

  it("salva e recarrega configurações mantendo valores normalizados entre 0 e 100", () => {
    const storage = createMemoryStorage();
    const custom: GameSettings = {
      textSpeed: "rapido",
      bgmVolume: 35,
      sfxVolume: 90,
      voiceVolume: 50,
      fullscreen: true
    };

    saveSettings(custom, storage);
    expect(loadSettings(storage)).toEqual(custom);

    const clamped = normalizeSettings({
      textSpeed: "invalido",
      bgmVolume: 150,
      sfxVolume: -20,
      voiceVolume: 140,
      fullscreen: 0
    });

    expect(clamped).toEqual({
      textSpeed: "normal",
      bgmVolume: 100,
      sfxVolume: 0,
      voiceVolume: 100,
      fullscreen: false
    });
  });

  it("mapeia presets de velocidade do texto para milissegundos coerentes", () => {
    expect(textSpeedToMs("lento")).toBeGreaterThan(textSpeedToMs("normal"));
    expect(textSpeedToMs("normal")).toBeGreaterThan(textSpeedToMs("rapido"));
    expect(textSpeedToMs("instantaneo")).toBe(0);
  });
});
