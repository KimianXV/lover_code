import type {
  AffectionMap,
  AnimType,
  CharacterDefinition,
  ChoiceOption,
  CompareOp,
  SetDescriptor,
  SetOp,
  SlotId,
  StoryCommand,
  StoryData
} from "@/schemas/storySchema";

export interface StageCharacterState {
  id: string;
  expression: string;
  anim: AnimType;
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

export interface ExecutionFrame {
  frameId: string;
  commands: StoryCommand[];
  index: number;
}

/**
 * Estado completo e 100% serializável do motor (pronto para Save/Load na Etapa 8).
 */
export interface EngineState {
  currentScene: string | null;
  executionStack: ExecutionFrame[];
  vars: Record<string, unknown>;
  background: string;
  characters: StageSlots;
  exitAnims: SlotExitAnims;
  waitingType: "say" | "choice" | null;
  dialogueLine: ActiveDialogueLine | null;
  choiceMenu: ActiveChoiceMenu | null;
  affectionEvents: AffectionFeedbackEvent[];
  sfxEvents: SfxTriggerEvent[];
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

export function cloneSerializable<T>(value: T): T {
  return JSON.parse(JSON.stringify(value ?? {})) as T;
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
  options: { expression?: string; anim?: AnimType } = {}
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

  nextCharacters[slotName] = {
    id: normalizedChar,
    expression: options.expression || prevInTarget?.expression || "neutro",
    anim: options.anim || "fade"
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
  expression: string
): EngineState {
  const normalizedChar = charId.toLowerCase();
  const nextCharacters: StageSlots = { ...state.characters };
  let changed = false;

  (["left", "center", "right"] as const).forEach((pos) => {
    const existing = nextCharacters[pos];
    if (existing && existing.id === normalizedChar) {
      nextCharacters[pos] = { ...existing, expression };
      changed = true;
    }
  });

  return changed ? { ...state, characters: nextCharacters } : state;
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
 * Avança comandos instantâneos até atingir um `say`, `choice` ou o fim da cena.
 */
export function runUntilInteractive(
  initialState: EngineState,
  storyData: StoryData,
  charactersCatalog: Record<string, CharacterDefinition>
): EngineState {
  let state: EngineState = {
    ...initialState,
    executionStack: initialState.executionStack.map((f) => ({ ...f })),
    vars: cloneSerializable(initialState.vars),
    characters: { ...initialState.characters },
    exitAnims: { ...initialState.exitAnims },
    affectionEvents: [...initialState.affectionEvents],
    sfxEvents: [...(initialState.sfxEvents || [])],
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

      case "show": {
        state = placeCharacterOnState(state, cmd.char, cmd.slot || "center", {
          expression: cmd.expression,
          anim: cmd.anim || "fade"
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
        if (charKey && cmd.expression) {
          state = updateCharacterExpressionInState(state, charKey, cmd.expression);
        }
        const nextLineId = state.lineCounter + 1;
        const resolvedText = interpolateText(state.vars, cmd.text);
        const lineKey = `${frameId}#${cmdIndex}`;

        state.lineCounter = nextLineId;
        state.waitingType = "say";
        state.choiceMenu = null;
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
            text: resolvedText,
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
  startSceneOverride?: string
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
    affectionEvents: [],
    sfxEvents: [],
    bgmOverride: null,
    history: [],
    lineCounter: 0,
    feedbackCounter: 0
  };

  return runUntilInteractive(blankState, storyData, charactersCatalog);
}

export function advanceEngineAfterSay(
  currentState: EngineState,
  storyData: StoryData,
  charactersCatalog: Record<string, CharacterDefinition>
): EngineState {
  if (currentState.waitingType !== "say") return currentState;
  return runUntilInteractive(
    { ...currentState, waitingType: null },
    storyData,
    charactersCatalog
  );
}

export function selectEngineChoice(
  currentState: EngineState,
  option: ActiveChoiceOption,
  storyData: StoryData,
  charactersCatalog: Record<string, CharacterDefinition>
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

  const choiceLogId = currentState.lineCounter + 1;
  const nextHistory: BacklogEntry[] = [
    ...(currentState.history || []),
    {
      id: choiceLogId,
      kind: "choice" as const,
      speaker: "Escolha",
      color: "#93c5fd",
      text: option.displayText,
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
      feedbackCounter: nextCounter,
      affectionEvents:
        events.length > 0
          ? [...currentState.affectionEvents, ...events].slice(-8)
          : currentState.affectionEvents
    },
    storyData,
    charactersCatalog
  );
}

export function jumpEngineToScene(
  currentState: EngineState,
  sceneId: string,
  storyData: StoryData,
  charactersCatalog: Record<string, CharacterDefinition>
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
      choiceMenu: null
    },
    storyData,
    charactersCatalog
  );
}
