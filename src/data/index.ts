import rawAudio from "./audio.json";
import rawBackgrounds from "./backgrounds.json";
import rawCharacters from "./characters.json";
import rawCutscenes from "./cutscenes.json";
import rawMeta from "./story/_meta.json";
import {
  AudioCatalogSchema,
  BackgroundsFileSchema,
  CharactersFileSchema,
  CutscenesCatalogSchema,
  StoryChapterSchema,
  StoryMetaSchema,
  validateGameData,
  type AudioCatalog,
  type BackgroundsMap,
  type CharacterDefinition,
  type CutscenesCatalog,
  type StoryCommand,
  type StoryData
} from "@/schemas/storySchema";

const rawChapterModules = import.meta.glob("./story/[!_]*.json", {
  eager: true,
  import: "default"
}) as Record<string, unknown>;

const parsedChars = CharactersFileSchema.parse(rawCharacters);
const parsedBackgrounds = BackgroundsFileSchema.parse(rawBackgrounds);
const parsedAudio = AudioCatalogSchema.parse(rawAudio);
const parsedCutscenes = CutscenesCatalogSchema.parse(rawCutscenes);
const parsedMeta = StoryMetaSchema.parse(rawMeta);

const chapterEntries = Object.entries(rawChapterModules)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([filePath, mod]) => ({
    sourceName: filePath.replace("./", "src/data/"),
    data: mod
  }));

if (import.meta.env.DEV) {
  const report = validateGameData({
    charactersFile: rawCharacters,
    backgroundsFile: rawBackgrounds,
    audioFile: rawAudio,
    cutscenesFile: rawCutscenes,
    storyMeta: rawMeta,
    chapters: chapterEntries
  });

  if (report.warnings.length > 0) {
    console.warn("[Lover Code Validator] Avisos nos JSON de dados:", report.warnings);
  }
  if (report.errors.length > 0) {
    console.error("[Lover Code Validator] Erros encontrados nos JSON de dados:", report.errors);
  }
}

const mergedScenes: Record<string, StoryCommand[]> = {};
for (const entry of chapterEntries) {
  const chapter = StoryChapterSchema.parse(entry.data);
  for (const [sceneId, commands] of Object.entries(chapter.scenes)) {
    if (mergedScenes[sceneId]) {
      throw new Error(
        `ID de cena duplicado "${sceneId}" ao mesclar "${entry.sourceName}".`
      );
    }
    mergedScenes[sceneId] = commands;
  }
}

export const EXPRESSIONS_LIST: string[] = parsedChars.expressionsList;
export const CHARACTERS_DATA: Record<string, CharacterDefinition> = parsedChars.characters;
export const BACKGROUNDS: BackgroundsMap = parsedBackgrounds;
export const AUDIO_DATA: AudioCatalog = parsedAudio;
export const CUTSCENES_DATA: CutscenesCatalog = parsedCutscenes;

export const STORY_DATA: StoryData = {
  startScene: parsedMeta.startScene,
  initialVars: parsedMeta.initialVars,
  scenes: mergedScenes
};
