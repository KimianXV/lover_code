import { describe, expect, it } from "vitest";
import { AUDIO_DATA, CHARACTERS_DATA } from "@/data";
import {
  computeEffectiveAudioVolume,
  resolveActiveBgmTrack
} from "@/engine/audioManager";
import { createInitialEngineState } from "@/engine/interpreter";
import type { StoryData } from "@/schemas/storySchema";

describe("Gerenciador de Áudio e Comandos bgm/sfx (Etapa 9)", () => {
  it("calcula volume efetivo combinando slider (0-100), baseVolume e mute", () => {
    expect(computeEffectiveAudioVolume(100, { label: "Teste", src: "/x.wav", baseVolume: 0.8 })).toBeCloseTo(
      0.8
    );
    expect(computeEffectiveAudioVolume(50, { label: "Teste", src: "/x.wav", baseVolume: 0.8 })).toBeCloseTo(
      0.4
    );
    expect(computeEffectiveAudioVolume(100, { label: "Teste", src: "/x.wav", baseVolume: 0.8 }, true)).toBe(
      0
    );
  });

  it("resolve a trilha ativa para tela de título, padrão do cenário e override explícito", () => {
    expect(
      resolveActiveBgmTrack({
        screen: "title",
        background: "rural",
        bgmOverride: null,
        catalog: AUDIO_DATA
      })
    ).toBe("title");

    expect(
      resolveActiveBgmTrack({
        screen: "playing",
        background: "rural",
        bgmOverride: null,
        catalog: AUDIO_DATA
      })
    ).toBe("html_css");

    expect(
      resolveActiveBgmTrack({
        screen: "playing",
        background: "dream",
        bgmOverride: null,
        catalog: AUDIO_DATA
      })
    ).toBe("dream");

    expect(
      resolveActiveBgmTrack({
        screen: "playing",
        background: "station",
        bgmOverride: "js_encounter",
        catalog: AUDIO_DATA
      })
    ).toBe("js_encounter");

    expect(
      resolveActiveBgmTrack({
        screen: "playing",
        background: "loft_alert",
        bgmOverride: null,
        catalog: AUDIO_DATA
      })
    ).toBe("inspiring");

    expect(
      resolveActiveBgmTrack({
        screen: "playing",
        background: "rural",
        bgmOverride: "city",
        catalog: AUDIO_DATA
      })
    ).toBe("city");

    expect(
      resolveActiveBgmTrack({
        screen: "playing",
        background: "rural",
        bgmOverride: "stop",
        catalog: AUDIO_DATA
      })
    ).toBeNull();
  });

  it("processa comandos bgm e sfx diretamente no roteiro", () => {
    const story: StoryData = {
      startScene: "cena_som",
      initialVars: {},
      scenes: {
        cena_som: [
          { type: "bg", bg: "rural" },
          { type: "bgm", track: "city" },
          { type: "sfx", sfx: "choice" },
          { type: "say", char: "css", text: "Testando som!" }
        ]
      }
    };

    const state = createInitialEngineState(story, CHARACTERS_DATA);
    expect(state.bgmOverride).toBe("city");
    expect(state.sfxEvents).toHaveLength(1);
    expect(state.sfxEvents[0].sfxId).toBe("choice");
  });
});
