import { z } from "zod";
import { RESERVED_INLINE_TAGS, validateRichTextSyntax } from "../engine/richText";

// ============================================================================
// Primitivos e Catálogos (characters.json, backgrounds.json, audio.json, cutscenes.json)
// ============================================================================
export const SlotSchema = z.enum(["left", "center", "right"]);
export type SlotId = z.infer<typeof SlotSchema>;

export const AnimSchema = z.enum(["fade", "slide"]);
export type AnimType = z.infer<typeof AnimSchema>;

export const SetOpSchema = z.enum(["=", "+=", "-="]);
export type SetOp = z.infer<typeof SetOpSchema>;

export const CompareOpSchema = z.enum([
  "===",
  "==",
  "!==",
  "!=",
  ">",
  ">=",
  "<",
  "<=",
  "truthy",
  "falsy"
]);
export type CompareOp = z.infer<typeof CompareOpSchema>;

// Efeitos visuais instantâneos (Etapa 10.1)
export const FX_EFFECTS_LIST = [
  "shake",
  "flash",
  "heartbeat",
  "glitch",
  "blink",
  "borderPulse"
] as const;
export const FxEffectSchema = z.enum(FX_EFFECTS_LIST);
export type FxEffectType = z.infer<typeof FxEffectSchema>;

export const FxIntensitySchema = z.enum(["soft", "normal", "strong"]);
export type FxIntensity = z.infer<typeof FxIntensitySchema>;

// Overlays atmosféricos persistentes (Etapas 10.1 / 10.4)
export const OVERLAY_IDS_LIST = [
  "geoShapes",
  "goldenDust",
  "dataRain",
  "neonFlicker",
  "requestStreaks",
  "alertStrobe",
  "scanlines",
  "sparkles"
] as const;
export const OverlayIdSchema = z.enum(OVERLAY_IDS_LIST);
export type OverlayId = z.infer<typeof OverlayIdSchema>;

// Efeitos visuais específicos no sprite do personagem (Etapa 10.4)
export const SPRITE_FX_LIST = ["none", "floatHat", "blush", "deepBlush"] as const;
export const SpriteFxSchema = z.enum(SPRITE_FX_LIST);
export type SpriteFxType = z.infer<typeof SpriteFxSchema>;

export const OverlayActionSchema = z.enum(["start", "stop", "clear"]);
export type OverlayAction = z.infer<typeof OverlayActionSchema>;

// Filtros visuais persistentes (Etapa 10.1)
export const FILTER_PRESETS_LIST = [
  "none",
  "dream",
  "grayscale",
  "freeze",
  "warm",
  "blur"
] as const;
export const FilterPresetSchema = z.enum(FILTER_PRESETS_LIST);
export type FilterPreset = z.infer<typeof FilterPresetSchema>;

export const KenBurnsSchema = z.enum([
  "none",
  "zoomIn",
  "zoomOut",
  "panRight",
  "panLeft",
  "panUp"
]);
export type KenBurnsEffect = z.infer<typeof KenBurnsSchema>;

export const CSS_SCENE_PRESETS_LIST = [
  "deploy_train_rural",
  "deploy_train_city",
  "blanket_important",
  "compile_terminal",
  "compile_trio_html",
  "compile_trio_js",
  "compile_trio_all"
] as const;
export const CssScenePresetSchema = z.enum(CSS_SCENE_PRESETS_LIST);
export type CssScenePreset = z.infer<typeof CssScenePresetSchema>;

export const ExpressionDetailSchema = z.object({
  label: z.string().min(1),
  face: z.string().min(1),
  moodColor: z.string().min(1),
  sprite: z.string().nullable()
});
export type ExpressionDetail = z.infer<typeof ExpressionDetailSchema>;

export const CharacterDefinitionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  code: z.string().min(1),
  role: z.string().min(1),
  color: z.string().min(1),
  gradient: z.string().min(1),
  expressions: z.record(z.string(), ExpressionDetailSchema)
});
export type CharacterDefinition = z.infer<typeof CharacterDefinitionSchema>;

export const CharactersFileSchema = z.object({
  expressionsList: z.array(z.string().min(1)).min(1),
  characters: z.record(z.string(), CharacterDefinitionSchema)
});
export type CharactersFile = z.infer<typeof CharactersFileSchema>;

export const BackgroundItemSchema = z.object({
  label: z.string().min(1),
  image: z.string().nullable().optional()
});
export type BackgroundItem = z.infer<typeof BackgroundItemSchema>;

export const BackgroundsFileSchema = z.record(z.string(), BackgroundItemSchema);
export type BackgroundsMap = z.infer<typeof BackgroundsFileSchema>;

export const AudioEntrySchema = z.object({
  label: z.string().min(1),
  src: z.string().min(1),
  baseVolume: z.number().min(0).max(1).optional()
});
export type AudioEntry = z.infer<typeof AudioEntrySchema>;

export const AudioCatalogSchema = z.object({
  bgm: z.record(z.string(), AudioEntrySchema),
  sfx: z.record(z.string(), AudioEntrySchema),
  sceneBgmDefaults: z.record(z.string(), z.string()).optional()
});
export type AudioCatalog = z.infer<typeof AudioCatalogSchema>;

// Catálogo de Cutscenes e CGs (Etapas 10.1 / 10.3)
export const CgEntrySchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    chapter: z.string().optional(),
    description: z.string().optional(),
    src: z.string().min(1).optional(),
    cssScene: CssScenePresetSchema.optional()
  })
  .superRefine((cg, ctx) => {
    if (!cg.src && !cg.cssScene) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `CG "${cg.id}" exige 'src' (imagem) ou 'cssScene' (placeholder CSS).`
      });
    }
  });
export type CgEntry = z.infer<typeof CgEntrySchema>;

export const CutsceneCameraSchema = z.object({
  zoom: z.number().min(0.8).max(2.2).optional(),
  focus: SlotSchema.optional()
});
export type CutsceneCamera = z.infer<typeof CutsceneCameraSchema>;

export const CutsceneStepSchema = z
  .object({
    image: z.string().min(1).optional(),
    cssScene: CssScenePresetSchema.optional(),
    caption: z.string().optional(),
    speaker: z.string().optional(),
    duration: z.number().int().min(300).max(20000).optional(),
    wait: z.number().int().min(0).max(10000).optional(),
    kenBurns: KenBurnsSchema.optional(),
    camera: CutsceneCameraSchema.optional(),
    fx: FxEffectSchema.optional(),
    fxIntensity: FxIntensitySchema.optional(),
    filter: FilterPresetSchema.optional(),
    overlay: OverlayIdSchema.optional(),
    bgm: z.string().min(1).optional(),
    sfx: z.string().min(1).optional()
  })
  .superRefine((step, ctx) => {
    if (!step.image && !step.cssScene) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Passo de cutscene exige 'image' ou 'cssScene'."
      });
    }
  });
export type CutsceneStep = z.infer<typeof CutsceneStepSchema>;

export const CutsceneDefinitionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  skippable: z.boolean().optional(),
  unlockCg: z.union([z.string().min(1), z.array(z.string().min(1))]).optional(),
  steps: z.array(CutsceneStepSchema).min(1)
});
export type CutsceneDefinition = z.infer<typeof CutsceneDefinitionSchema>;

export const CutscenesCatalogSchema = z.object({
  cgs: z.record(z.string(), CgEntrySchema),
  cutscenes: z.record(z.string(), CutsceneDefinitionSchema)
});
export type CutscenesCatalog = z.infer<typeof CutscenesCatalogSchema>;

// ============================================================================
// Comandos do Roteiro (StoryCommand recursivo)
// ============================================================================
export const JsonPrimitiveSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);
export type JsonPrimitive = z.infer<typeof JsonPrimitiveSchema>;

export const SingleSetDescriptorSchema = z.object({
  var: z.string().min(1),
  value: JsonPrimitiveSchema,
  op: SetOpSchema.optional()
});
export type SingleSetDescriptor = z.infer<typeof SingleSetDescriptorSchema>;

export const SetDescriptorSchema = z.union([
  SingleSetDescriptorSchema,
  z.array(SingleSetDescriptorSchema)
]);
export type SetDescriptor = z.infer<typeof SetDescriptorSchema>;

export const ConditionObjectSchema = z.object({
  var: z.string().min(1),
  op: CompareOpSchema.optional(),
  value: JsonPrimitiveSchema.optional()
});
export type ConditionObject = z.infer<typeof ConditionObjectSchema>;

export const AffectionMapSchema = z.record(z.string().min(1), z.number());
export type AffectionMap = z.infer<typeof AffectionMapSchema>;

export type ChoiceOption = {
  text: string;
  notice?: string;
  set?: SetDescriptor;
  affection?: AffectionMap;
  condition?: ConditionObject;
  jump?: string;
  then?: StoryCommand[];
  _note?: string;
};

export type StoryCommand =
  | {
      type: "bg";
      bg?: string;
      value?: string;
      _note?: string;
    }
  | {
      type: "show";
      char: string;
      slot?: SlotId;
      expression?: string;
      anim?: AnimType;
      spriteFx?: SpriteFxType;
      _note?: string;
    }
  | {
      type: "hide";
      char?: string;
      slot?: SlotId;
      target?: string;
      all?: boolean;
      anim?: AnimType;
      _note?: string;
    }
  | {
      type: "say";
      char?: string;
      speaker?: string;
      color?: string;
      expression?: string;
      spriteFx?: SpriteFxType;
      text: string;
      _note?: string;
    }
  | {
      type: "set";
      var: string;
      value: JsonPrimitive;
      op?: SetOp;
      _note?: string;
    }
  | {
      type: "jump";
      target?: string;
      scene?: string;
      _note?: string;
    }
  | {
      type: "choice";
      prompt?: string;
      options: ChoiceOption[];
      _note?: string;
    }
  | {
      type: "if";
      condition?: ConditionObject;
      var?: string;
      op?: CompareOp;
      value?: JsonPrimitive;
      jump?: string;
      elseJump?: string;
      then?: StoryCommand[];
      else?: StoryCommand[];
      _note?: string;
    }
  | {
      type: "bgm";
      track: string; // ID em audio.json.bgm ou "stop"
      _note?: string;
    }
  | {
      type: "sfx";
      sfx: string; // ID em audio.json.sfx
      _note?: string;
    }
  | {
      type: "fx";
      effect: FxEffectType;
      intensity?: FxIntensity;
      duration?: number;
      color?: string;
      _note?: string;
    }
  | {
      type: "overlay";
      id?: OverlayId;
      action: OverlayAction;
      _note?: string;
    }
  | {
      type: "filter";
      preset: FilterPreset;
      duration?: number;
      _note?: string;
    }
  | {
      type: "camera";
      zoom?: number;
      focus?: SlotId;
      panX?: number;
      panY?: number;
      duration?: number;
      reset?: boolean;
      _note?: string;
    }
  | {
      type: "wait";
      ms: number;
      _note?: string;
    }
  | {
      type: "titleCard";
      title: string;
      subtitle?: string;
      duration?: number;
      _note?: string;
    }
  | {
      type: "cutscene";
      id: string;
      _note?: string;
    }
  | {
      type: "cg";
      id?: string;
      action?: "show" | "hide";
      caption?: string;
      _note?: string;
    };

export const ChoiceOptionSchema: z.ZodType<ChoiceOption> = z.lazy(() =>
  z.object({
    text: z.string().min(1),
    notice: z.string().min(1).optional(),
    set: SetDescriptorSchema.optional(),
    affection: AffectionMapSchema.optional(),
    condition: ConditionObjectSchema.optional(),
    jump: z.string().min(1).optional(),
    then: z.array(StoryCommandSchema).optional(),
    _note: z.string().optional()
  })
);

export const StoryCommandSchema: z.ZodType<StoryCommand> = z.lazy(() =>
  z
    .discriminatedUnion("type", [
      z.object({
        type: z.literal("bg"),
        bg: z.string().min(1).optional(),
        value: z.string().min(1).optional(),
        _note: z.string().optional()
      }),

      z.object({
        type: z.literal("show"),
        char: z.string().min(1),
        slot: SlotSchema.optional(),
        expression: z.string().min(1).optional(),
        anim: AnimSchema.optional(),
        spriteFx: SpriteFxSchema.optional(),
        _note: z.string().optional()
      }),

      z.object({
        type: z.literal("hide"),
        char: z.string().min(1).optional(),
        slot: SlotSchema.optional(),
        target: z.string().min(1).optional(),
        all: z.boolean().optional(),
        anim: AnimSchema.optional(),
        _note: z.string().optional()
      }),

      z.object({
        type: z.literal("say"),
        char: z.string().min(1).optional(),
        speaker: z.string().optional(),
        color: z.string().optional(),
        expression: z.string().min(1).optional(),
        spriteFx: SpriteFxSchema.optional(),
        text: z.string(),
        _note: z.string().optional()
      }),

      z.object({
        type: z.literal("set"),
        var: z.string().min(1),
        value: JsonPrimitiveSchema,
        op: SetOpSchema.optional(),
        _note: z.string().optional()
      }),

      z.object({
        type: z.literal("jump"),
        target: z.string().min(1).optional(),
        scene: z.string().min(1).optional(),
        _note: z.string().optional()
      }),

      z.object({
        type: z.literal("choice"),
        prompt: z.string().optional(),
        options: z.array(ChoiceOptionSchema).min(1),
        _note: z.string().optional()
      }),

      z.object({
        type: z.literal("if"),
        condition: ConditionObjectSchema.optional(),
        var: z.string().min(1).optional(),
        op: CompareOpSchema.optional(),
        value: JsonPrimitiveSchema.optional(),
        jump: z.string().min(1).optional(),
        elseJump: z.string().min(1).optional(),
        then: z.array(StoryCommandSchema).optional(),
        else: z.array(StoryCommandSchema).optional(),
        _note: z.string().optional()
      }),

      z.object({
        type: z.literal("bgm"),
        track: z.string().min(1),
        _note: z.string().optional()
      }),

      z.object({
        type: z.literal("sfx"),
        sfx: z.string().min(1),
        _note: z.string().optional()
      }),

      z.object({
        type: z.literal("fx"),
        effect: FxEffectSchema,
        intensity: FxIntensitySchema.optional(),
        duration: z.number().int().min(80).max(10000).optional(),
        color: z.string().min(1).optional(),
        _note: z.string().optional()
      }),

      z.object({
        type: z.literal("overlay"),
        id: OverlayIdSchema.optional(),
        action: OverlayActionSchema,
        _note: z.string().optional()
      }),

      z.object({
        type: z.literal("filter"),
        preset: FilterPresetSchema,
        duration: z.number().int().min(0).max(10000).optional(),
        _note: z.string().optional()
      }),

      z.object({
        type: z.literal("camera"),
        zoom: z.number().min(0.8).max(2.2).optional(),
        focus: SlotSchema.optional(),
        panX: z.number().min(-35).max(35).optional(),
        panY: z.number().min(-35).max(35).optional(),
        duration: z.number().int().min(0).max(10000).optional(),
        reset: z.boolean().optional(),
        _note: z.string().optional()
      }),

      z.object({
        type: z.literal("wait"),
        ms: z.number().int().min(50).max(20000),
        _note: z.string().optional()
      }),

      z.object({
        type: z.literal("titleCard"),
        title: z.string().min(1),
        subtitle: z.string().optional(),
        duration: z.number().int().min(500).max(15000).optional(),
        _note: z.string().optional()
      }),

      z.object({
        type: z.literal("cutscene"),
        id: z.string().min(1),
        _note: z.string().optional()
      }),

      z.object({
        type: z.literal("cg"),
        id: z.string().min(1).optional(),
        action: z.enum(["show", "hide"]).optional(),
        caption: z.string().optional(),
        _note: z.string().optional()
      })
    ])
    .superRefine((cmd, ctx) => {
      if (cmd.type === "bg" && !cmd.bg && !cmd.value) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Comando 'bg' exige 'bg' ou 'value'."
        });
      } else if (cmd.type === "hide" && !cmd.all && !cmd.char && !cmd.slot && !cmd.target) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Comando 'hide' exige 'char', 'slot', 'target' ou 'all: true'."
        });
      } else if (cmd.type === "jump" && !cmd.target && !cmd.scene) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Comando 'jump' exige 'target' ou 'scene'."
        });
      } else if (cmd.type === "if" && !cmd.condition?.var && !cmd.var) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Comando 'if' exige 'var' ou 'condition.var'."
        });
      } else if (cmd.type === "overlay" && cmd.action !== "clear" && !cmd.id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Comando 'overlay' com action 'start' ou 'stop' exige 'id'."
        });
      } else if (cmd.type === "cg" && cmd.action !== "hide" && !cmd.id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Comando 'cg' exige 'id' (ou 'action: \"hide\"' para ocultar)."
        });
      }
    })
);

export const StoryMetaSchema = z.object({
  startScene: z.string().min(1),
  initialVars: z.record(z.string(), z.unknown())
});
export type StoryMeta = z.infer<typeof StoryMetaSchema>;

export const StoryChapterSchema = z.object({
  chapterId: z.string().min(1),
  title: z.string().min(1).optional(),
  scenes: z.record(z.string(), z.array(StoryCommandSchema).min(1))
});
export type StoryChapter = z.infer<typeof StoryChapterSchema>;

export interface StoryData {
  startScene: string;
  initialVars: Record<string, unknown>;
  scenes: Record<string, StoryCommand[]>;
}

// ============================================================================
// Validador Estrito de Referências Cruzadas (Personagens, Expressões, Jumps, BGs, VFX, Cutscenes)
// ============================================================================
export interface ValidationResult {
  errors: string[];
  warnings: string[];
}

function isCustomCssBackground(bgValue: string): boolean {
  return (
    bgValue.startsWith("#") ||
    bgValue.startsWith("rgb") ||
    bgValue.startsWith("hsl") ||
    bgValue.startsWith("linear-gradient") ||
    bgValue.startsWith("radial-gradient") ||
    bgValue.startsWith("url(") ||
    bgValue.startsWith("/")
  );
}

function collectInitialVarPaths(obj: Record<string, unknown>, prefix = ""): Set<string> {
  const paths = new Set<string>();
  for (const [key, val] of Object.entries(obj)) {
    const currentPath = prefix ? `${prefix}.${key}` : key;
    paths.add(currentPath);
    if (val !== null && typeof val === "object" && !Array.isArray(val)) {
      for (const nested of collectInitialVarPaths(val as Record<string, unknown>, currentPath)) {
        paths.add(nested);
      }
    }
  }
  return paths;
}

export function validateGameData(params: {
  charactersFile: unknown;
  backgroundsFile: unknown;
  audioFile?: unknown;
  cutscenesFile?: unknown;
  storyMeta: unknown;
  chapters: Array<{ sourceName: string; data: unknown }>;
}): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const charsParsed = CharactersFileSchema.safeParse(params.charactersFile);
  if (!charsParsed.success) {
    charsParsed.error.issues.forEach((issue) => {
      errors.push(`[characters.json] ${issue.path.join(".")}: ${issue.message}`);
    });
  }

  const bgsParsed = BackgroundsFileSchema.safeParse(params.backgroundsFile);
  if (!bgsParsed.success) {
    bgsParsed.error.issues.forEach((issue) => {
      errors.push(`[backgrounds.json] ${issue.path.join(".")}: ${issue.message}`);
    });
  }

  let parsedAudio: AudioCatalog | null = null;
  if (params.audioFile !== undefined) {
    const audioRes = AudioCatalogSchema.safeParse(params.audioFile);
    if (!audioRes.success) {
      audioRes.error.issues.forEach((issue) => {
        errors.push(`[audio.json] ${issue.path.join(".")}: ${issue.message}`);
      });
    } else {
      parsedAudio = audioRes.data;
    }
  }

  let parsedCutscenes: CutscenesCatalog | null = null;
  if (params.cutscenesFile !== undefined) {
    const csRes = CutscenesCatalogSchema.safeParse(params.cutscenesFile);
    if (!csRes.success) {
      csRes.error.issues.forEach((issue) => {
        errors.push(`[cutscenes.json] ${issue.path.join(".")}: ${issue.message}`);
      });
    } else {
      parsedCutscenes = csRes.data;
      for (const [cgKey, cgDef] of Object.entries(parsedCutscenes.cgs)) {
        if (cgKey !== cgDef.id) {
          errors.push(
            `[cutscenes.json] CG "${cgKey}" difere da propriedade interna id="${cgDef.id}".`
          );
        }
      }
      for (const [csKey, csDef] of Object.entries(parsedCutscenes.cutscenes)) {
        if (csKey !== csDef.id) {
          errors.push(
            `[cutscenes.json] Cutscene "${csKey}" difere da propriedade interna id="${csDef.id}".`
          );
        }
        if (csDef.unlockCg) {
          const cgIds = Array.isArray(csDef.unlockCg) ? csDef.unlockCg : [csDef.unlockCg];
          for (const targetCg of cgIds) {
            if (!parsedCutscenes.cgs[targetCg]) {
              errors.push(
                `[cutscenes.json] Cutscene "${csKey}" referencia unlockCg inexistente "${targetCg}".`
              );
            }
          }
        }
        csDef.steps.forEach((step, stepIdx) => {
          if (step.bgm && parsedAudio && step.bgm !== "stop" && !parsedAudio.bgm[step.bgm]) {
            errors.push(
              `[cutscenes.json] Cutscene "${csKey}".steps[${stepIdx}] referencia bgm inexistente "${step.bgm}".`
            );
          }
          if (step.sfx && parsedAudio && !parsedAudio.sfx[step.sfx]) {
            errors.push(
              `[cutscenes.json] Cutscene "${csKey}".steps[${stepIdx}] referencia sfx inexistente "${step.sfx}".`
            );
          }
        });
      }
    }
  }

  const metaParsed = StoryMetaSchema.safeParse(params.storyMeta);
  if (!metaParsed.success) {
    metaParsed.error.issues.forEach((issue) => {
      errors.push(`[story/_meta.json] ${issue.path.join(".")}: ${issue.message}`);
    });
  }

  const parsedChapters: Array<{ sourceName: string; chapter: StoryChapter }> = [];
  for (const item of params.chapters) {
    const res = StoryChapterSchema.safeParse(item.data);
    if (!res.success) {
      res.error.issues.forEach((issue) => {
        errors.push(`[${item.sourceName}] ${issue.path.join(".")}: ${issue.message}`);
      });
    } else {
      parsedChapters.push({ sourceName: item.sourceName, chapter: res.data });
    }
  }

  if (!charsParsed.success || !bgsParsed.success || !metaParsed.success) {
    return { errors, warnings };
  }

  const characters = charsParsed.data.characters;
  const backgrounds = bgsParsed.data;
  const meta = metaParsed.data;

  // Verifica consistência entre id da chave e campo id interno em characters.json
  for (const [charKey, charDef] of Object.entries(characters)) {
    if (charKey !== charDef.id) {
      errors.push(
        `[characters.json] A chave "${charKey}" difere da propriedade interna id="${charDef.id}".`
      );
    }
    for (const requiredExpr of charsParsed.data.expressionsList) {
      if (!charDef.expressions[requiredExpr]) {
        warnings.push(
          `[characters.json] Personagem "${charKey}" não possui a expressão padrão "${requiredExpr}".`
        );
      }
    }
  }

  // Junta todas as cenas detectando IDs duplicados entre capítulos
  const allScenes = new Map<string, { sourceName: string; commands: StoryCommand[] }>();
  for (const { sourceName, chapter } of parsedChapters) {
    for (const [sceneId, commands] of Object.entries(chapter.scenes)) {
      const existing = allScenes.get(sceneId);
      if (existing) {
        errors.push(
          `Cena duplicada "${sceneId}" encontrada em "${sourceName}" e "${existing.sourceName}".`
        );
      } else {
        allScenes.set(sceneId, { sourceName, commands });
      }
    }
  }

  if (!allScenes.has(meta.startScene)) {
    errors.push(
      `[story/_meta.json] startScene="${meta.startScene}" não existe em nenhum capítulo.`
    );
  }

  const knownVars = collectInitialVarPaths(meta.initialVars);
  const referencedScenes = new Set<string>([meta.startScene]);
  const readVars = new Set<string>();

  const registerSetVars = (desc?: SetDescriptor) => {
    if (!desc) return;
    const list = Array.isArray(desc) ? desc : [desc];
    for (const item of list) {
      knownVars.add(item.var);
    }
  };

  // Primeira passagem: coleta todas as variáveis escritas com `set`
  const collectWritesFromCommands = (commands: StoryCommand[]) => {
    for (const cmd of commands) {
      if (cmd.type === "set") {
        knownVars.add(cmd.var);
      } else if (cmd.type === "choice") {
        for (const opt of cmd.options) {
          registerSetVars(opt.set);
          if (opt.affection) {
            for (const charKey of Object.keys(opt.affection)) {
              knownVars.add(`affection.${charKey.toLowerCase()}`);
            }
          }
          if (opt.then) collectWritesFromCommands(opt.then);
        }
      } else if (cmd.type === "if") {
        if (cmd.then) collectWritesFromCommands(cmd.then);
        if (cmd.else) collectWritesFromCommands(cmd.else);
      }
    }
  };

  for (const { commands } of allScenes.values()) {
    collectWritesFromCommands(commands);
  }

  const checkInterpolations = (text: string | undefined, location: string) => {
    if (!text) return;
    const regex = /\{([a-zA-Z0-9_.]+)\}/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const varName = match[1];
      if (RESERVED_INLINE_TAGS.has(varName.toLowerCase())) {
        continue;
      }
      readVars.add(varName);
      if (!knownVars.has(varName)) {
        warnings.push(
          `${location}: interpolação "{${varName}}" nunca foi declarada em initialVars ou 'set'.`
        );
      }
    }

    const richIssues = validateRichTextSyntax(text);
    for (const issue of richIssues) {
      errors.push(`${location}: ${issue}`);
    }
  };

  // Segunda passagem: valida referências cruzadas de cada comando
  const validateCommandList = (commands: StoryCommand[], locationPrefix: string) => {
    commands.forEach((cmd, idx) => {
      const loc = `${locationPrefix}[${idx}] (${cmd.type})`;

      switch (cmd.type) {
        case "bg": {
          const bgKey = cmd.bg || cmd.value || "";
          if (!backgrounds[bgKey] && !isCustomCssBackground(bgKey)) {
            errors.push(`${loc}: fundo "${bgKey}" não está cadastrado em backgrounds.json.`);
          }
          break;
        }

        case "show": {
          const charKey = cmd.char.toLowerCase();
          const charDef = characters[charKey];
          if (!charDef) {
            errors.push(`${loc}: personagem "${cmd.char}" não existe em characters.json.`);
          } else if (cmd.expression && !charDef.expressions[cmd.expression]) {
            errors.push(
              `${loc}: expressão "${cmd.expression}" inválida para "${charKey}". Disponíveis: ${Object.keys(
                charDef.expressions
              ).join(", ")}.`
            );
          }
          break;
        }

        case "hide": {
          if (cmd.char) {
            const charKey = cmd.char.toLowerCase();
            if (!characters[charKey]) {
              errors.push(`${loc}: personagem "${cmd.char}" não existe em characters.json.`);
            }
          }
          break;
        }

        case "say": {
          if (cmd.char) {
            const charKey = cmd.char.toLowerCase();
            const charDef = characters[charKey];
            if (!charDef) {
              errors.push(`${loc}: personagem "${cmd.char}" não existe em characters.json.`);
            } else if (cmd.expression && !charDef.expressions[cmd.expression]) {
              errors.push(
                `${loc}: expressão "${cmd.expression}" inválida para "${charKey}".`
              );
            }
          }
          checkInterpolations(cmd.text, loc);
          break;
        }

        case "jump": {
          const target = cmd.target || cmd.scene || "";
          referencedScenes.add(target);
          if (!allScenes.has(target)) {
            errors.push(`${loc}: jump aponta para cena inexistente "${target}".`);
          }
          break;
        }

        case "choice": {
          checkInterpolations(cmd.prompt, loc);
          cmd.options.forEach((opt, optIdx) => {
            const optLoc = `${loc}.options[${optIdx}]`;
            checkInterpolations(opt.text, optLoc);
            checkInterpolations(opt.notice, optLoc);
            if (opt.affection) {
              for (const charKey of Object.keys(opt.affection)) {
                if (!characters[charKey.toLowerCase()]) {
                  errors.push(
                    `${optLoc}.affection: personagem "${charKey}" não existe em characters.json.`
                  );
                }
              }
            }
            if (opt.condition) {
              readVars.add(opt.condition.var);
              if (!knownVars.has(opt.condition.var)) {
                warnings.push(
                  `${optLoc}.condition: variável "${opt.condition.var}" não consta em initialVars nem em 'set'.`
                );
              }
            }
            if (opt.jump) {
              referencedScenes.add(opt.jump);
              if (!allScenes.has(opt.jump)) {
                errors.push(`${optLoc}: jump aponta para cena inexistente "${opt.jump}".`);
              }
            }
            if (opt.then) {
              validateCommandList(opt.then, `${optLoc}.then`);
            }
          });
          break;
        }

        case "if": {
          const varPath = cmd.condition?.var || cmd.var || "";
          readVars.add(varPath);
          if (!knownVars.has(varPath)) {
            warnings.push(
              `${loc}: variável "${varPath}" lida no 'if' não consta em initialVars nem em comandos 'set'.`
            );
          }
          if (cmd.jump) {
            referencedScenes.add(cmd.jump);
            if (!allScenes.has(cmd.jump)) {
              errors.push(`${loc}: jump aponta para cena inexistente "${cmd.jump}".`);
            }
          }
          if (cmd.elseJump) {
            referencedScenes.add(cmd.elseJump);
            if (!allScenes.has(cmd.elseJump)) {
              errors.push(`${loc}: elseJump aponta para cena inexistente "${cmd.elseJump}".`);
            }
          }
          if (cmd.then) {
            validateCommandList(cmd.then, `${loc}.then`);
          }
          if (cmd.else) {
            validateCommandList(cmd.else, `${loc}.else`);
          }
          break;
        }

        case "bgm": {
          if (parsedAudio && cmd.track !== "stop" && !parsedAudio.bgm[cmd.track]) {
            errors.push(`${loc}: faixa bgm "${cmd.track}" não existe em audio.json.`);
          }
          break;
        }

        case "sfx": {
          if (parsedAudio && !parsedAudio.sfx[cmd.sfx]) {
            errors.push(`${loc}: efeito sfx "${cmd.sfx}" não existe em audio.json.`);
          }
          break;
        }

        case "titleCard": {
          checkInterpolations(cmd.title, loc);
          checkInterpolations(cmd.subtitle, loc);
          break;
        }

        case "cutscene": {
          if (parsedCutscenes && !parsedCutscenes.cutscenes[cmd.id]) {
            errors.push(`${loc}: cutscene "${cmd.id}" não existe em cutscenes.json.`);
          }
          break;
        }

        case "cg": {
          if (
            cmd.action !== "hide" &&
            cmd.id &&
            !cmd.id.startsWith("/") &&
            parsedCutscenes &&
            !parsedCutscenes.cgs[cmd.id]
          ) {
            errors.push(`${loc}: CG "${cmd.id}" não existe em cutscenes.json.`);
          }
          checkInterpolations(cmd.caption, loc);
          break;
        }

        case "set":
        case "fx":
        case "overlay":
        case "filter":
        case "camera":
        case "wait":
          break;
      }
    });
  };

  for (const [sceneId, { sourceName, commands }] of allScenes.entries()) {
    validateCommandList(commands, `[${sourceName}] scenes.${sceneId}`);
  }

  for (const [sceneId, { sourceName }] of allScenes.entries()) {
    if (!referencedScenes.has(sceneId)) {
      warnings.push(`[${sourceName}] Cena "${sceneId}" nunca é referenciada (inalcançável).`);
    }
  }

  return { errors, warnings };
}
