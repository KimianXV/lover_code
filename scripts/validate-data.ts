import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateGameData } from "../src/schemas/storySchema.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, "../src/data");
const storyDir = path.join(dataDir, "story");

function readJsonFile(filePath: string): unknown {
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw) as unknown;
}

function main(): void {
  const charactersPath = path.join(dataDir, "characters.json");
  const backgroundsPath = path.join(dataDir, "backgrounds.json");
  const audioPath = path.join(dataDir, "audio.json");
  const cutscenesPath = path.join(dataDir, "cutscenes.json");
  const metaPath = path.join(storyDir, "_meta.json");

  const charactersFile = readJsonFile(charactersPath);
  const backgroundsFile = readJsonFile(backgroundsPath);
  const audioFile = readJsonFile(audioPath);
  const cutscenesFile = readJsonFile(cutscenesPath);
  const storyMeta = readJsonFile(metaPath);

  const chapterFiles = fs
    .readdirSync(storyDir)
    .filter((file) => file.endsWith(".json") && !file.startsWith("_"))
    .sort();

  const chapters = chapterFiles.map((file) => ({
    sourceName: `src/data/story/${file}`,
    data: readJsonFile(path.join(storyDir, file))
  }));

  const { errors, warnings } = validateGameData({
    charactersFile,
    backgroundsFile,
    audioFile,
    cutscenesFile,
    storyMeta,
    chapters
  });

  if (warnings.length > 0) {
    console.warn(`\n⚠ ${warnings.length} aviso(s) de validação:`);
    for (const w of warnings) {
      console.warn(`  - ${w}`);
    }
  }

  if (errors.length > 0) {
    console.error(`\n✖ ${errors.length} erro(s) encontrado(s) nos JSON de dados:`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `✔ Dados validados com sucesso (${chapters.length} capítulo(s), 0 erros, ${warnings.length} avisos).`
  );
}

main();
