import { RESERVED_INLINE_TAGS, stripRichTextTags } from "./richText";
import type {
  AffectionMap,
  AnimType,
  CharacterDefinition,
  ChoiceOption,
  CompareOp,
  CssScenePreset,
  CutscenesCatalog,
  FilterPreset,
  FxEffectType,
  FxIntensity,
  OverlayAction,
  OverlayId,
  SetDescriptor,
  SetOp,
  SlotId,
  SpriteFxType,
  StoryCommand,
  StoryData
} from "@/schemas/storySchema";

export interface StageCharacterState {
  id: string;
  expression: string;
  anim: AnimType;
  spriteFx?: SpriteFxType;
}

export type StageSlots = Record<SlotId, StageCharacterState | null>;
export type SlotExitAnims = Record<SlotId, AnimType>;

export interface ActiveDialogueLine {
  id: number;
  lineKey: string;
  speaker: string;
  color: string;
  charKey: string;
  text: string;
}

export interface BacklogEntry {
  id: number;
  kind: "say" | "choice";
  speaker: string;
  color: string;
  text: string;
  lineKey: string;
}

export interface ActiveChoiceOption extends ChoiceOption {
  id: number;
  displayText: string;
}

export interface ActiveChoiceMenu {
  prompt: string;
  options: ActiveChoiceOption[];
}

export interface AffectionFeedbackEvent {
  id: number;
  charId: string;
  charName: string;
  color: string;
  delta: number;
  total: number;
}

export interface SfxTriggerEvent {
  id: number;
  sfxId: string;
}

export interface FxTriggerEvent {
  id: number;
  effect: FxEffectType;
  intensity: FxIntensity;
  duration: number;
  color?: string;
}

export interface ChoiceNoticeEvent {
  id: number;
  text: string;
}

export interface FilterState {
  preset: FilterPreset;
  duration: number;
}

export interface CameraState {
  zoom: number;
  focus: SlotId;
  panX: number;
  panY: number;
  duration: number;
}

export interface ActiveWaitState {
  ms: number;
}

export interface ActiveTitleCardState {
  title: string;
  subtitle?: string;
  duration: number;
}

export interface ActiveCgState {
  id: string;
  src?: string;
  cssScene?: CssScenePreset;
  title: string;
  caption?: string;
}

export interface ExecutionFrame {
  frameId: string;
  commands: StoryCommand[];
  index: number;
}

export type EngineWaitingType = "say" | "choice" | "wait" | "titleCard" | "cutscene" | null;

/**
 * Estado completo e 100% serializável do motor (incluindo VFX, câmera, CGs e cutscenes).
 */
export interface EngineState {
  currentScene: string | null;
  executionStack: ExecutionFrame[];
  vars: Record<string, unknown>;
  background: string;
  characters: StageSlots;
  exitAnims: SlotExitAnims;
  waitingType: EngineWaitingType;
  dialogueLine: ActiveDialogueLine | null;
  choiceMenu: ActiveChoiceMenu | null;
  activeWait: ActiveWaitState | null;
  activeTitleCard: ActiveTitleCardState | null;
  activeCutsceneId: string | null;
  activeCg: ActiveCgState | null;
  activeOverlays: OverlayId[];
  activeFilter: FilterState;
  camera: CameraState;
  affectionEvents: AffectionFeedbackEvent[];
  sfxEvents: SfxTriggerEvent[];
  fxEvents: FxTriggerEvent[];
  noticeEvents: ChoiceNoticeEvent[];
  bgmOverride: string | null;
  history: BacklogEntry[];
  lineCounter: number;
  feedbackCounter: number;
}

export const EMPTY_SLOTS: StageSlots = {
  left: null,
  center: null,
  right: null
};

export const DEFAULT_EXIT_ANIMS: SlotExitAnims = {
  left: "fade",
  center: "fade",
  right: "fade"
};

export const DEFAULT_FILTER_STATE: FilterState = {
  preset: "none",
  duration: 400
};

export const DEFAULT_CAMERA_STATE: CameraState = {
  zoom: 1,
  focus: "center",
  panX: 0,
  panY: 0,
  duration: 700
};

export function cloneSerializable<T>(value: T): T {
  return JSON.parse(JSON.stringify(value ?? {})) as T;
}

/**
 * Garante retrocompatibilidade ao carregar saves antigos que ainda não tinham campos de VFX.
 */
export function normalizeEngineState(raw: EngineState): EngineState {
  const cloned = cloneSerializable(raw);
  return {
    ...cloned,
    characters: cloned.characters ?? { ...EMPTY_SLOTS },
    exitAnims: cloned.exitAnims ?? { ...DEFAULT_EXIT_ANIMS },
    activeWait: cloned.activeWait ?? null,
    activeTitleCard: cloned.activeTitleCard ?? null,
    activeCutsceneId: cloned.activeCutsceneId ?? null,
    activeCg: cloned.activeCg ?? null,
    activeOverlays: Array.isArray(cloned.activeOverlays) ? cloned.activeOverlays : [],
    activeFilter: cloned.activeFilter ?? { ...DEFAULT_FILTER_STATE },
    camera: cloned.camera ?? { ...DEFAULT_CAMERA_STATE },
    affectionEvents: Array.isArray(cloned.affectionEvents) ? cloned.affectionEvents : [],
    sfxEvents: Array.isArray(cloned.sfxEvents) ? cloned.sfxEvents : [],
    fxEvents: Array.isArray(cloned.fxEvents) ? cloned.fxEvents : [],
    noticeEvents: Array.isArray(cloned.noticeEvents) ? cloned.noticeEvents : [],
    bgmOverride: cloned.bgmOverride ?? null,
    history: Array.isArray(cloned.history) ? cloned.history : [],
    lineCounter: typeof cloned.lineCounter === "number" ? cloned.lineCounter : 0,
    feedbackCounter: typeof cloned.feedbackCounter === "number" ? cloned.feedbackCounter : 0
  };
}

export function readNestedVar(varsObj: Record<string, unknown>, path: string): unknown {
  if (!path) return undefined;
  const parts = path.split(".");
  let ref: unknown = varsObj;
  for (const part of parts) {
    if (ref === null || typeof ref !== "object") return undefined;
    ref = (ref as Record<string, unknown>)[part];
  }
  return ref;
}

export function writeNestedVar(
  varsObj: Record<string, unknown>,
  path: string,
  value: unknown,
  op: SetOp = "="
): void {
  if (!path) return;
  const parts = path.split(".");
  let ref: Record<string, unknown> = varsObj;

  for (let i = 0; i < parts.length - 1; i += 1) {
    const key = parts[i];
    const next = ref[key];
    if (next === null || typeof next !== "object" || Array.isArray(next)) {
      ref[key] = {};
    }
    ref = ref[key] as Record<string, unknown>;
  }

  const lastKey = parts[parts.length - 1];
  const current = ref[lastKey];

  if (op === "+=") {
    ref[lastKey] = (Number(current) || 0) + Number(value);
  } else if (op === "-=") {
    ref[lastKey] = (Number(current) || 0) - Number(value);
  } else {
    ref[lastKey] = value;
  }
}

function snapshotAffectionMap(varsObj: Record<string, unknown>): Record<string, number> {
  const raw = varsObj.affection;
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  const snap: Record<string, number> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    snap[key.toLowerCase()] = Number(val) || 0;
  }
  return snap;
}

function buildAffectionEventsFromDiff(
  beforeSnap: Record<string, number>,
  afterVars: Record<string, unknown>,
  charactersCatalog: Record<string, CharacterDefinition>,
  startCounter: number
): { events: AffectionFeedbackEvent[]; nextCounter: number } {
  const afterSnap = snapshotAffectionMap(afterVars);
  const allKeys = new Set([...Object.keys(beforeSnap), ...Object.keys(afterSnap)]);
  const events: AffectionFeedbackEvent[] = [];
  let counter = startCounter;

  for (const charId of allKeys) {
    const prevVal = beforeSnap[charId] ?? 0;
    const nextVal = afterSnap[charId] ?? 0;
    const delta = nextVal - prevVal;
    if (delta !== 0) {
      counter += 1;
      const charInfo = charactersCatalog[charId];
      events.push({
        id: counter,
        charId,
        charName: charInfo?.name ?? charId.toUpperCase(),
        color: charInfo?.color ?? "#ff6fa5",
        delta,
        total: nextVal
      });
    }
  }

  return { events, nextCounter: counter };
}

export function applySetDescriptor(varsObj: Record<string, unknown>, desc?: SetDescriptor): void {
  if (!desc) return;
  if (Array.isArray(desc)) {
    for (const item of desc) {
      writeNestedVar(varsObj, item.var, item.value, item.op || "=");
    }
    return;
  }
  writeNestedVar(varsObj, desc.var, desc.value, desc.op || "=");
}

export function applyAffectionMap(
  varsObj: Record<string, unknown>,
  affection?: AffectionMap
): void {
  if (!affection) return;
  for (const [charKey, delta] of Object.entries(affection)) {
    const normalized = charKey.toLowerCase();
    writeNestedVar(varsObj, `affection.${normalized}`, delta, "+=");
  }
}

export function evaluateCondition(
  varsObj: Record<string, unknown>,
  params: { var: string; op?: CompareOp; value?: unknown }
): boolean {
  const left = readNestedVar(varsObj, params.var);
  const right = params.value;
  const op = params.op || "===";

  switch (op) {
    case "===":
      return left === right;
    case "==":
      return left == right;
    case "!==":
      return left !== right;
    case "!=":
      return left != right;
    case ">":
      return Number(left) > Number(right);
    case ">=":
      return Number(left) >= Number(right);
    case "<":
      return Number(left) < Number(right);
    case "<=":
      return Number(left) <= Number(right);
    case "truthy":
      return Boolean(left);
    case "falsy":
      return !left;
  }
}

export function interpolateText(varsObj: Record<string, unknown>, rawText?: string): string {
  if (!rawText) return "";
  return rawText.replace(/\{([a-zA-Z0-9_.]+)\}/g, (match, varPath: string) => {
    if (RESERVED_INLINE_TAGS.has(varPath.toLowerCase())) {
      return match;
    }
    const val = readNestedVar(varsObj, varPath);
    return val !== undefined ? String(val) : match;
  });
}

function isSlotId(key: string): key is SlotId {
  return key === "left" || key === "center" || key === "right";
}

export function placeCharacterOnState(
  state: EngineState,
  charId: string,
  slotName: SlotId = "center",
  options: { expression?: string; anim?: AnimType; spriteFx?: SpriteFxType } = {}
): EngineState {
  const normalizedChar = charId.toLowerCase();
  const nextCharacters: StageSlots = { ...state.characters };
  const nextExitAnims: SlotExitAnims = { ...state.exitAnims };
  const prevInTarget = nextCharacters[slotName];

  (["left", "center", "right"] as const).forEach((pos) => {
    if (pos !== slotName && nextCharacters[pos]?.id === normalizedChar) {
      nextExitAnims[pos] = options.anim || "fade";
      nextCharacters[pos] = null;
    }
  });

  const nextSpriteFx =
    options.spriteFx !== undefined
      ? options.spriteFx
      : prevInTarget?.id === normalizedChar
        ? prevInTarget.spriteFx
        : undefined;

  nextCharacters[slotName] = {
    id: normalizedChar,
    expression: options.expression || prevInTarget?.expression || "neutro",
    anim: options.anim || "fade",
    ...(nextSpriteFx && nextSpriteFx !== "none" ? { spriteFx: nextSpriteFx } : {})
  };

  return {
    ...state,
    characters: nextCharacters,
    exitAnims: nextExitAnims
  };
}

export function removeCharacterFromState(
  state: EngineState,
  slotOrCharId: string,
  anim: AnimType = "fade"
): EngineState {
  const key = slotOrCharId.toLowerCase();
  const nextCharacters: StageSlots = { ...state.characters };
  const nextExitAnims: SlotExitAnims = { ...state.exitAnims };

  if (isSlotId(key)) {
    nextExitAnims[key] = anim;
    nextCharacters[key] = null;
  } else {
    (["left", "center", "right"] as const).forEach((pos) => {
      if (nextCharacters[pos]?.id === key) {
        nextExitAnims[pos] = anim;
        nextCharacters[pos] = null;
      }
    });
  }

  return {
    ...state,
    characters: nextCharacters,
    exitAnims: nextExitAnims
  };
}

export function clearCharactersFromState(
  state: EngineState,
  anim: AnimType = "fade"
): EngineState {
  return {
    ...state,
    characters: { ...EMPTY_SLOTS },
    exitAnims: { left: anim, center: anim, right: anim }
  };
}

export function updateCharacterExpressionInState(
  state: EngineState,
  charId: string,
  expression?: string,
  spriteFx?: SpriteFxType
): EngineState {
  const normalizedChar = charId.toLowerCase();
  const nextCharacters: StageSlots = { ...state.characters };
  let changed = false;

  (["left", "center", "right"] as const).forEach((pos) => {
    const existing = nextCharacters[pos];
    if (existing && existing.id === normalizedChar) {
      const updated: StageCharacterState = {
        ...existing,
        expression: expression || existing.expression
      };
      if (spriteFx !== undefined) {
        if (spriteFx === "none") {
          delete updated.spriteFx;
        } else {
          updated.spriteFx = spriteFx;
        }
      }
      nextCharacters[pos] = updated;
      changed = true;
    }
  });

  return changed ? { ...state, characters: nextCharacters } : state;
}

export function applyOverlayActionToList(
  current: OverlayId[],
  action: OverlayAction,
  id?: OverlayId
): OverlayId[] {
  if (action === "clear") {
    return [];
  }
  if (!id) {
    return current;
  }
  if (action === "start") {
    return current.includes(id) ? current : [...current, id];
  }
  return current.filter((item) => item !== id);
}

export function triggerInstantFxOnState(
  state: EngineState,
  params: {
    effect: FxEffectType;
    intensity?: FxIntensity;
    duration?: number;
    color?: string;
  }
): EngineState {
  const nextId = state.feedbackCounter + 1;
  const event: FxTriggerEvent = {
    id: nextId,
    effect: params.effect,
    intensity: params.intensity || "normal",
    duration: params.duration ?? 560,
    color: params.color
  };

  return {
    ...state,
    feedbackCounter: nextId,
    fxEvents: [...(state.fxEvents || []), event].slice(-8)
  };
}

const MAX_HISTORY_ENTRIES = 150;

function popNextCommand(
  stack: ExecutionFrame[]
): { cmd: StoryCommand; frameId: string; cmdIndex: number } | null {
  while (stack.length > 0) {
    const topFrame = stack[stack.length - 1];
    if (topFrame.index < topFrame.commands.length) {
      const cmdIndex = topFrame.index;
      const cmd = topFrame.commands[cmdIndex];
      topFrame.index += 1;
      return { cmd, frameId: topFrame.frameId, cmdIndex };
    }
    stack.pop();
  }
  return null;
}

function resolveSpeaker(
  cmd: Extract<StoryCommand, { type: "say" }>,
  charactersCatalog: Record<string, CharacterDefinition>
): { speaker: string; color: string; charKey: string } {
  const charKey = cmd.char ? cmd.char.toLowerCase() : "";
  const charInfo = charKey ? charactersCatalog[charKey] : undefined;

  const speaker =
    cmd.speaker !== undefined ? cmd.speaker : charInfo ? charInfo.name : "";
  const color = cmd.color || charInfo?.color || "#ff6fa5";

  return { speaker, color, charKey };
}

/**
 * Avança comandos instantâneos até atingir um passo interativo/temporizado
 * (`say`, `choice`, `wait`, `titleCard`, `cutscene`) ou o fim da cena.
 */
export function runUntilInteractive(
  initialState: EngineState,
  storyData: StoryData,
  charactersCatalog: Record<string, CharacterDefinition>,
  cutscenesCatalog?: CutscenesCatalog
): EngineState {
  let state: EngineState = {
    ...initialState,
    executionStack: initialState.executionStack.map((f) => ({ ...f })),
    vars: cloneSerializable(initialState.vars),
    characters: { ...initialState.characters },
    exitAnims: { ...initialState.exitAnims },
    activeOverlays: [...(initialState.activeOverlays || [])],
    activeFilter: initialState.activeFilter
      ? { ...initialState.activeFilter }
      : { ...DEFAULT_FILTER_STATE },
    camera: initialState.camera ? { ...initialState.camera } : { ...DEFAULT_CAMERA_STATE },
    activeCg: initialState.activeCg ? { ...initialState.activeCg } : null,
    affectionEvents: [...initialState.affectionEvents],
    sfxEvents: [...(initialState.sfxEvents || [])],
    fxEvents: [...(initialState.fxEvents || [])],
    noticeEvents: [...(initialState.noticeEvents || [])],
    bgmOverride: initialState.bgmOverride ?? null,
    history: [...(initialState.history || [])]
  };

  if (state.waitingType !== null) {
    return state;
  }

  const switchScene = (sceneId: string): boolean => {
    const commands = storyData.scenes[sceneId];
    if (!commands) {
      console.error(`Cena "${sceneId}" não encontrada em STORY_DATA.scenes.`);
      state.executionStack = [];
      return false;
    }
    state.currentScene = sceneId;
    state.executionStack = [{ frameId: `scene:${sceneId}`, commands, index: 0 }];
    return true;
  };

  let guard = 0;
  const MAX_INSTANT_STEPS = 500;

  while (state.waitingType === null && guard < MAX_INSTANT_STEPS) {
    guard += 1;
    const popped = popNextCommand(state.executionStack);

    if (!popped) {
      return state;
    }

    const { cmd, frameId, cmdIndex } = popped;

    switch (cmd.type) {
      case "bg": {
        state.background = cmd.bg || cmd.value || "none";
        // Ao trocar de cenário sem um bgm explícito logo depois, libera para o padrão do cenário
        state.bgmOverride = null;
        state.activeCg = null;
        break;
      }

      case "bgm": {
        state.bgmOverride = cmd.track;
        break;
      }

      case "sfx": {
        const nextId = state.feedbackCounter + 1;
        state.feedbackCounter = nextId;
        state.sfxEvents = [...state.sfxEvents, { id: nextId, sfxId: cmd.sfx }].slice(-8);
        break;
      }

      case "fx": {
        state = triggerInstantFxOnState(state, {
          effect: cmd.effect,
          intensity: cmd.intensity,
          duration: cmd.duration,
          color: cmd.color
        });
        break;
      }

      case "overlay": {
        state.activeOverlays = applyOverlayActionToList(
          state.activeOverlays,
          cmd.action,
          cmd.id
        );
        break;
      }

      case "filter": {
        state.activeFilter = {
          preset: cmd.preset,
          duration: cmd.duration ?? 400
        };
        break;
      }

      case "camera": {
        if (cmd.reset) {
          state.camera = {
            ...DEFAULT_CAMERA_STATE,
            duration: cmd.duration ?? DEFAULT_CAMERA_STATE.duration
          };
        } else {
          state.camera = {
            zoom: cmd.zoom ?? state.camera.zoom,
            focus: cmd.focus ?? state.camera.focus,
            panX: cmd.panX ?? state.camera.panX,
            panY: cmd.panY ?? state.camera.panY,
            duration: cmd.duration ?? 700
          };
        }
        break;
      }

      case "cg": {
        if (cmd.action === "hide" || !cmd.id) {
          state.activeCg = null;
        } else {
          const cgEntry = cutscenesCatalog?.cgs[cmd.id];
          const src = cgEntry?.src ?? (cmd.id.startsWith("/") ? cmd.id : undefined);
          const title = cgEntry ? cgEntry.title : cmd.id;
          state.activeCg = {
            id: cmd.id,
            src,
            cssScene: cgEntry?.cssScene,
            title,
            caption: cmd.caption ? interpolateText(state.vars, cmd.caption) : undefined
          };
        }
        break;
      }

      case "wait": {
        state.waitingType = "wait";
        state.choiceMenu = null;
        state.activeWait = { ms: cmd.ms };
        state.activeTitleCard = null;
        state.activeCutsceneId = null;
        return state;
      }

      case "titleCard": {
        state.waitingType = "titleCard";
        state.choiceMenu = null;
        state.dialogueLine = null;
        state.activeWait = null;
        state.activeCutsceneId = null;
        state.activeTitleCard = {
          title: interpolateText(state.vars, cmd.title),
          subtitle: cmd.subtitle ? interpolateText(state.vars, cmd.subtitle) : undefined,
          duration: cmd.duration ?? 2500
        };
        return state;
      }

      case "cutscene": {
        state.waitingType = "cutscene";
        state.choiceMenu = null;
        state.dialogueLine = null;
        state.activeWait = null;
        state.activeTitleCard = null;
        state.activeCutsceneId = cmd.id;
        return state;
      }

      case "show": {
        // Quando os personagens entram no palco, oculta automaticamente qualquer imagem de cutscene/CG ativa
        state.activeCg = null;
        state = placeCharacterOnState(state, cmd.char, cmd.slot || "center", {
          expression: cmd.expression,
          anim: cmd.anim || "fade",
          spriteFx: cmd.spriteFx
        });
        break;
      }

      case "hide": {
        const exitAnim = cmd.anim || "fade";
        if (cmd.all) {
          state = clearCharactersFromState(state, exitAnim);
        } else {
          const target = cmd.slot || cmd.char || cmd.target || "";
          if (target) {
            state = removeCharacterFromState(state, target, exitAnim);
          }
        }
        break;
      }

      case "set": {
        const beforeAffection = snapshotAffectionMap(state.vars);
        applySetDescriptor(state.vars, cmd);
        const { events, nextCounter } = buildAffectionEventsFromDiff(
          beforeAffection,
          state.vars,
          charactersCatalog,
          state.feedbackCounter
        );
        if (events.length > 0) {
          state.feedbackCounter = nextCounter;
          state.affectionEvents = [...state.affectionEvents, ...events].slice(-8);
        }
        break;
      }

      case "if": {
        const varPath = cmd.condition?.var || cmd.var || "";
        const op = cmd.condition?.op || cmd.op || "===";
        const value = cmd.condition ? cmd.condition.value : cmd.value;
        const passed = evaluateCondition(state.vars, { var: varPath, op, value });

        if (passed) {
          if (cmd.jump) {
            switchScene(cmd.jump);
          } else if (cmd.then && cmd.then.length > 0) {
            state.executionStack.push({
              frameId: `${frameId}>if(${cmdIndex}).then`,
              commands: cmd.then,
              index: 0
            });
          }
        } else if (cmd.elseJump) {
          switchScene(cmd.elseJump);
        } else if (cmd.else && cmd.else.length > 0) {
          state.executionStack.push({
            frameId: `${frameId}>if(${cmdIndex}).else`,
            commands: cmd.else,
            index: 0
          });
        }
        break;
      }

      case "jump": {
        const target = cmd.target || cmd.scene || "";
        if (target) {
          switchScene(target);
        }
        break;
      }

      case "say": {
        const { speaker, color, charKey } = resolveSpeaker(cmd, charactersCatalog);
        if (charKey && (cmd.expression || cmd.spriteFx !== undefined)) {
          state = updateCharacterExpressionInState(state, charKey, cmd.expression, cmd.spriteFx);
        }
        const nextLineId = state.lineCounter + 1;
        const resolvedText = interpolateText(state.vars, cmd.text);
        const lineKey = `${frameId}#${cmdIndex}`;

        state.lineCounter = nextLineId;
        state.waitingType = "say";
        state.choiceMenu = null;
        state.activeWait = null;
        state.activeTitleCard = null;
        state.activeCutsceneId = null;
        state.dialogueLine = {
          id: nextLineId,
          lineKey,
          speaker,
          color,
          charKey,
          text: resolvedText
        };
        state.history = [
          ...state.history,
          {
            id: nextLineId,
            kind: "say" as const,
            speaker,
            color,
            text: stripRichTextTags(resolvedText),
            lineKey
          }
        ].slice(-MAX_HISTORY_ENTRIES);
        return state;
      }

      case "choice": {
        const visibleOptions = cmd.options.filter((opt) =>
          opt.condition ? evaluateCondition(state.vars, opt.condition) : true
        );
        if (visibleOptions.length === 0) {
          break;
        }
        state.waitingType = "choice";
        state.activeWait = null;
        state.activeTitleCard = null;
        state.activeCutsceneId = null;
        const prompt = cmd.prompt ? interpolateText(state.vars, cmd.prompt) : "";
        const options: ActiveChoiceOption[] = visibleOptions.map((opt, idx) => ({
          ...opt,
          id: idx,
          displayText: interpolateText(state.vars, opt.text)
        }));
        state.choiceMenu = { prompt, options };
        return state;
      }
    }
  }

  if (guard >= MAX_INSTANT_STEPS) {
    console.error("Limite de passos instantâneos atingido (possível loop infinito de jump).");
  }

  return state;
}

export function createInitialEngineState(
  storyData: StoryData,
  charactersCatalog: Record<string, CharacterDefinition>,
  startSceneOverride?: string,
  cutscenesCatalog?: CutscenesCatalog
): EngineState {
  const firstScene =
    startSceneOverride || storyData.startScene || Object.keys(storyData.scenes)[0] || null;
  const commands = firstScene ? storyData.scenes[firstScene] || [] : [];

  const blankState: EngineState = {
    currentScene: firstScene,
    executionStack: firstScene ? [{ frameId: `scene:${firstScene}`, commands, index: 0 }] : [],
    vars: cloneSerializable(storyData.initialVars),
    background: "none",
    characters: { ...EMPTY_SLOTS },
    exitAnims: { ...DEFAULT_EXIT_ANIMS },
    waitingType: null,
    dialogueLine: null,
    choiceMenu: null,
    activeWait: null,
    activeTitleCard: null,
    activeCutsceneId: null,
    activeCg: null,
    activeOverlays: [],
    activeFilter: { ...DEFAULT_FILTER_STATE },
    camera: { ...DEFAULT_CAMERA_STATE },
    affectionEvents: [],
    sfxEvents: [],
    fxEvents: [],
    noticeEvents: [],
    bgmOverride: null,
    history: [],
    lineCounter: 0,
    feedbackCounter: 0
  };

  return runUntilInteractive(blankState, storyData, charactersCatalog, cutscenesCatalog);
}

export function advanceEngineAfterSay(
  currentState: EngineState,
  storyData: StoryData,
  charactersCatalog: Record<string, CharacterDefinition>,
  cutscenesCatalog?: CutscenesCatalog
): EngineState {
  if (currentState.waitingType !== "say") return currentState;
  return runUntilInteractive(
    { ...currentState, waitingType: null },
    storyData,
    charactersCatalog,
    cutscenesCatalog
  );
}

export function advanceEngineAfterTimedStep(
  currentState: EngineState,
  expectedType: "wait" | "titleCard" | "cutscene",
  storyData: StoryData,
  charactersCatalog: Record<string, CharacterDefinition>,
  cutscenesCatalog?: CutscenesCatalog
): EngineState {
  if (currentState.waitingType !== expectedType) return currentState;
  return runUntilInteractive(
    {
      ...currentState,
      waitingType: null,
      activeWait: expectedType === "wait" ? null : currentState.activeWait,
      activeTitleCard: expectedType === "titleCard" ? null : currentState.activeTitleCard,
      activeCutsceneId: expectedType === "cutscene" ? null : currentState.activeCutsceneId
    },
    storyData,
    charactersCatalog,
    cutscenesCatalog
  );
}

export function selectEngineChoice(
  currentState: EngineState,
  option: ActiveChoiceOption,
  storyData: StoryData,
  charactersCatalog: Record<string, CharacterDefinition>,
  cutscenesCatalog?: CutscenesCatalog
): EngineState {
  if (currentState.waitingType !== "choice") return currentState;

  const nextVars = cloneSerializable(currentState.vars);
  const beforeAffection = snapshotAffectionMap(nextVars);

  if (option.set) {
    applySetDescriptor(nextVars, option.set);
  }
  if (option.affection) {
    applyAffectionMap(nextVars, option.affection);
  }

  const { events, nextCounter } = buildAffectionEventsFromDiff(
    beforeAffection,
    nextVars,
    charactersCatalog,
    currentState.feedbackCounter
  );

  let finalCounter = nextCounter;
  let nextNoticeEvents = currentState.noticeEvents || [];
  if (option.notice) {
    finalCounter += 1;
    nextNoticeEvents = [
      ...nextNoticeEvents,
      {
        id: finalCounter,
        text: stripRichTextTags(interpolateText(nextVars, option.notice))
      }
    ].slice(-6);
  }

  const choiceLogId = currentState.lineCounter + 1;
  const nextHistory: BacklogEntry[] = [
    ...(currentState.history || []),
    {
      id: choiceLogId,
      kind: "choice" as const,
      speaker: "Escolha",
      color: "#93c5fd",
      text: stripRichTextTags(option.displayText),
      lineKey: `choice:${currentState.currentScene ?? "unknown"}:${option.id}`
    }
  ].slice(-MAX_HISTORY_ENTRIES);

  let nextScene = currentState.currentScene;
  let nextStack = currentState.executionStack.map((f) => ({ ...f }));
  const parentFrameId =
    nextStack.length > 0 ? nextStack[nextStack.length - 1].frameId : `scene:${nextScene ?? "root"}`;

  if (option.jump) {
    const targetCommands = storyData.scenes[option.jump];
    if (targetCommands) {
      nextScene = option.jump;
      nextStack = [{ frameId: `scene:${option.jump}`, commands: targetCommands, index: 0 }];
      if (option.then && option.then.length > 0) {
        nextStack.push({
          frameId: `${parentFrameId}>choice(${option.id}).then`,
          commands: option.then,
          index: 0
        });
      }
    } else {
      console.error(`Cena "${option.jump}" não encontrada ao escolher opção.`);
      nextStack = [];
    }
  } else if (option.then && option.then.length > 0) {
    nextStack.push({
      frameId: `${parentFrameId}>choice(${option.id}).then`,
      commands: option.then,
      index: 0
    });
  }

  return runUntilInteractive(
    {
      ...currentState,
      vars: nextVars,
      currentScene: nextScene,
      executionStack: nextStack,
      waitingType: null,
      choiceMenu: null,
      lineCounter: choiceLogId,
      history: nextHistory,
      feedbackCounter: finalCounter,
      noticeEvents: nextNoticeEvents,
      affectionEvents:
        events.length > 0
          ? [...currentState.affectionEvents, ...events].slice(-8)
          : currentState.affectionEvents
    },
    storyData,
    charactersCatalog,
    cutscenesCatalog
  );
}

export function jumpEngineToScene(
  currentState: EngineState,
  sceneId: string,
  storyData: StoryData,
  charactersCatalog: Record<string, CharacterDefinition>,
  cutscenesCatalog?: CutscenesCatalog
): EngineState {
  const targetCommands = storyData.scenes[sceneId];
  if (!targetCommands) {
    console.error(`Cena "${sceneId}" não encontrada em STORY_DATA.scenes.`);
    return currentState;
  }

  return runUntilInteractive(
    {
      ...currentState,
      currentScene: sceneId,
      executionStack: [{ frameId: `scene:${sceneId}`, commands: targetCommands, index: 0 }],
      waitingType: null,
      choiceMenu: null,
      activeWait: null,
      activeTitleCard: null,
      activeCutsceneId: null,
      activeCg: null,
      activeOverlays: [],
      activeFilter: { ...DEFAULT_FILTER_STATE },
      camera: { ...DEFAULT_CAMERA_STATE }
    },
    storyData,
    charactersCatalog,
    cutscenesCatalog
  );
}
