import { describe, expect, it } from "vitest";
import { CHARACTERS_DATA, CUTSCENES_DATA } from "@/data";
import {
  advanceEngineAfterSay,
  advanceEngineAfterTimedStep,
  createInitialEngineState,
  readNestedVar,
  selectEngineChoice
} from "@/engine/interpreter";
import type { StoryData } from "@/schemas/storySchema";

const MOCK_STORY: StoryData = {
  startScene: "inicio",
  initialVars: {
    rota: "nenhuma",
    affection: {
      html: 0,
      js: 0
    }
  },
  scenes: {
    inicio: [
      { type: "bg", bg: "rural" },
      { type: "show", char: "css", slot: "center", expression: "neutro", anim: "fade" },
      { type: "say", char: "css", expression: "feliz", text: "Olá mundo!" },
      {
        type: "choice",
        prompt: "Quem ajudar?",
        options: [
          {
            text: "Ajudar HTML (+2 HTML, -1 JS)",
            notice: "Heather Marshall vai se lembrar disso.",
            set: { var: "rota", value: "html" },
            affection: { html: 2, js: -1 },
            jump: "segunda_etapa"
          },
          {
            text: "Ajudar JS (+3 JS)",
            set: [
              { var: "rota", value: "js" },
              { var: "affection.js", op: "+=", value: 3 }
            ],
            jump: "segunda_etapa"
          }
        ]
      }
    ],
    segunda_etapa: [
      {
        type: "choice",
        options: [
          {
            text: "Opção secreta HTML",
            condition: { var: "affection.html", op: ">=", value: 2 },
            affection: { html: 1 },
            jump: "final"
          },
          {
            text: "Opção comum",
            jump: "final"
          }
        ]
      }
    ],
    final: [
      { type: "hide", slot: "center", anim: "slide" },
      {
        type: "if",
        var: "affection.html",
        op: ">=",
        value: 3,
        then: [{ type: "say", char: "html", text: "Pontos HTML: {affection.html}" }],
        else: [{ type: "say", char: "js", text: "Pontos JS: {affection.js}" }]
      }
    ]
  }
};

describe("Interpretador puro da Engine e Sistema de Afeição", () => {
  it("inicializa na cena inicial executando bg e show até o primeiro say", () => {
    const state = createInitialEngineState(MOCK_STORY, CHARACTERS_DATA);

    expect(state.currentScene).toBe("inicio");
    expect(state.background).toBe("rural");
    expect(state.characters.center?.id).toBe("css");
    expect(state.characters.center?.expression).toBe("feliz");
    expect(state.waitingType).toBe("say");
    expect(state.dialogueLine?.speaker).toBe("Criss");
    expect(state.dialogueLine?.text).toBe("Olá mundo!");
  });

  it("soma e subtrai pontos de afeição, gera eventos de feedback, filtra opção condicional e avalia if", () => {
    let state = createInitialEngineState(MOCK_STORY, CHARACTERS_DATA);
    state = advanceEngineAfterSay(state, MOCK_STORY, CHARACTERS_DATA);

    expect(state.waitingType).toBe("choice");

    // Escolhe a primeira opção (+2 HTML, -1 JS)
    const htmlOption = state.choiceMenu!.options[0];
    state = selectEngineChoice(state, htmlOption, MOCK_STORY, CHARACTERS_DATA);

    expect(readNestedVar(state.vars, "affection.html")).toBe(2);
    expect(readNestedVar(state.vars, "affection.js")).toBe(-1);
    expect(state.noticeEvents).toHaveLength(1);
    expect(state.noticeEvents[0].text).toBe("Heather Marshall vai se lembrar disso.");
    expect(state.affectionEvents).toHaveLength(2);
    expect(state.affectionEvents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ charId: "html", delta: 2, total: 2 }),
        expect.objectContaining({ charId: "js", delta: -1, total: -1 })
      ])
    );

    // Na segunda_etapa, a opção condicional (affection.html >= 2) deve estar disponível
    expect(state.waitingType).toBe("choice");
    expect(state.choiceMenu?.options).toHaveLength(2);
    expect(state.choiceMenu?.options[0].displayText).toBe("Opção secreta HTML");

    state = selectEngineChoice(state, state.choiceMenu!.options[0], MOCK_STORY, CHARACTERS_DATA);

    expect(state.currentScene).toBe("final");
    expect(readNestedVar(state.vars, "affection.html")).toBe(3);
    expect(state.dialogueLine?.speaker).toBe("Heather Marshall");
    expect(state.dialogueLine?.text).toBe("Pontos HTML: 3");
  });

  it("oculta opções cuja condition não é satisfeita", () => {
    let state = createInitialEngineState(MOCK_STORY, CHARACTERS_DATA);
    state = advanceEngineAfterSay(state, MOCK_STORY, CHARACTERS_DATA);

    // Escolhe JS (+3 JS, HTML permanece 0)
    const jsOption = state.choiceMenu!.options[1];
    state = selectEngineChoice(state, jsOption, MOCK_STORY, CHARACTERS_DATA);

    // Apenas "Opção comum" aparece pois affection.html < 2
    expect(state.choiceMenu?.options).toHaveLength(1);
    expect(state.choiceMenu?.options[0].displayText).toBe("Opção comum");
  });

  it("mantém o estado 100% serializável em JSON (pronto para Save/Load)", () => {
    const state = createInitialEngineState(MOCK_STORY, CHARACTERS_DATA);
    const serialized = JSON.stringify(state);
    const restored = JSON.parse(serialized);

    expect(restored).toEqual(state);
  });

  it("processa VFX (fx, overlay, filter, camera), wait, titleCard e cutscene preservando estado no Save/Load", () => {
    const vfxStory: StoryData = {
      startScene: "vfx_cena",
      initialVars: {},
      scenes: {
        vfx_cena: [
          { type: "bg", bg: "dream" },
          { type: "filter", preset: "dream", duration: 500 },
          { type: "overlay", id: "geoShapes", action: "start" },
          { type: "camera", zoom: 1.2, focus: "right", duration: 600 },
          { type: "fx", effect: "shake", intensity: "strong", duration: 550 },
          { type: "titleCard", title: "Prólogo", subtitle: "Sonho", duration: 1500 },
          { type: "cutscene", id: "abertura_sonho" },
          { type: "wait", ms: 400 },
          { type: "cg", id: "sonho_cascata" },
          { type: "say", char: "css", text: "{shake}Cena{/shake} com efeitos ativos!" },
          { type: "show", char: "css", slot: "center", expression: "feliz" },
          { type: "say", char: "css", text: "Personagem entrou e a CG sumiu!" }
        ]
      }
    };

    let state = createInitialEngineState(vfxStory, CHARACTERS_DATA, undefined, CUTSCENES_DATA);
    expect(state.activeFilter.preset).toBe("dream");
    expect(state.activeOverlays).toEqual(["geoShapes"]);
    expect(state.camera.zoom).toBe(1.2);
    expect(state.camera.focus).toBe("right");
    expect(state.fxEvents).toHaveLength(1);
    expect(state.fxEvents[0].effect).toBe("shake");
    expect(state.waitingType).toBe("titleCard");
    expect(state.activeTitleCard?.title).toBe("Prólogo");

    state = advanceEngineAfterTimedStep(
      state,
      "titleCard",
      vfxStory,
      CHARACTERS_DATA,
      CUTSCENES_DATA
    );
    expect(state.waitingType).toBe("cutscene");
    expect(state.activeCutsceneId).toBe("abertura_sonho");

    state = advanceEngineAfterTimedStep(
      state,
      "cutscene",
      vfxStory,
      CHARACTERS_DATA,
      CUTSCENES_DATA
    );
    expect(state.waitingType).toBe("wait");
    expect(state.activeWait?.ms).toBe(400);

    state = advanceEngineAfterTimedStep(state, "wait", vfxStory, CHARACTERS_DATA, CUTSCENES_DATA);
    expect(state.waitingType).toBe("say");
    expect(state.activeCg?.id).toBe("sonho_cascata");
    expect(state.activeCg?.src).toBe("/assets/cutscenes/dream_vortex.jpg");
    // Backlog guarda a fala limpa (sem {shake}) enquanto dialogueLine mantém as tags para o typewriter
    expect(state.dialogueLine?.text).toBe("{shake}Cena{/shake} com efeitos ativos!");
    expect(state.history[state.history.length - 1].text).toBe("Cena com efeitos ativos!");

    // Verifica serialização completa de overlays, filtro, câmera e CG ativa
    const restored = JSON.parse(JSON.stringify(state));
    expect(restored.activeOverlays).toEqual(["geoShapes"]);
    expect(restored.activeFilter.preset).toBe("dream");
    expect(restored.camera.zoom).toBe(1.2);
    expect(restored.activeCg.id).toBe("sonho_cascata");

    // Ao avançar para o comando `show`, a CG é ocultada automaticamente quando o personagem entra
    state = advanceEngineAfterSay(state, vfxStory, CHARACTERS_DATA, CUTSCENES_DATA);
    expect(state.characters.center?.id).toBe("css");
    expect(state.activeCg).toBeNull();
  });
});
