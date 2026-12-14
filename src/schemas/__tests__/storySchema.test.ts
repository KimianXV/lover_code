import { describe, expect, it } from "vitest";
import rawAudio from "@/data/audio.json";
import rawBackgrounds from "@/data/backgrounds.json";
import rawCharacters from "@/data/characters.json";
import rawCutscenes from "@/data/cutscenes.json";
import rawMeta from "@/data/story/_meta.json";
import { validateGameData } from "@/schemas/storySchema";

const allChapterModules = import.meta.glob("@/data/story/[!_]*.json", {
  eager: true,
  import: "default"
}) as Record<string, unknown>;

describe("Validador estrito de dados JSON (Zod)", () => {
  it("aprova todos os capítulos JSON reais do projeto sem erros nem avisos", () => {
    const chapters = Object.entries(allChapterModules)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([filePath, data]) => ({
        sourceName: filePath,
        data
      }));

    const report = validateGameData({
      charactersFile: rawCharacters,
      backgroundsFile: rawBackgrounds,
      audioFile: rawAudio,
      cutscenesFile: rawCutscenes,
      storyMeta: rawMeta,
      chapters
    });

    expect(report.errors).toEqual([]);
    expect(report.warnings).toEqual([]);
  });

  it("detecta jump quebrado, personagem inexistente, expressão inválida e áudio inexistente", () => {
    const brokenChapter = {
      chapterId: "cap_quebrado",
      scenes: {
        prologo_sonho: [
          { type: "bg", bg: "cenario_fantasma" },
          { type: "bgm", track: "musica_fantasma" },
          { type: "sfx", sfx: "efeito_fantasma" },
          { type: "cutscene", id: "cutscene_fantasma" },
          { type: "cg", id: "cg_fantasma" },
          { type: "show", char: "python", slot: "center" },
          { type: "say", char: "css", expression: "sonolenta", text: "Oi" },
          {
            type: "choice",
            options: [{ text: "Dar ponto", affection: { ruby: 2 } }]
          },
          { type: "jump", target: "cena_que_nao_existe" }
        ]
      }
    };

    const report = validateGameData({
      charactersFile: rawCharacters,
      backgroundsFile: rawBackgrounds,
      audioFile: rawAudio,
      cutscenesFile: rawCutscenes,
      storyMeta: rawMeta,
      chapters: [{ sourceName: "broken.json", data: brokenChapter }]
    });

    expect(report.errors.some((e) => e.includes("cenario_fantasma"))).toBe(true);
    expect(report.errors.some((e) => e.includes("musica_fantasma"))).toBe(true);
    expect(report.errors.some((e) => e.includes("efeito_fantasma"))).toBe(true);
    expect(report.errors.some((e) => e.includes("cutscene_fantasma"))).toBe(true);
    expect(report.errors.some((e) => e.includes("cg_fantasma"))).toBe(true);
    expect(report.errors.some((e) => e.includes("python"))).toBe(true);
    expect(report.errors.some((e) => e.includes("sonolenta"))).toBe(true);
    expect(report.errors.some((e) => e.includes("ruby"))).toBe(true);
    expect(report.errors.some((e) => e.includes("cena_que_nao_existe"))).toBe(true);
  });
});
