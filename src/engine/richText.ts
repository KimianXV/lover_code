export interface RichCharToken {
  char: string;
  shake: boolean;
  wave: boolean;
  color: string | null;
  speedFactor: number;
  pauseBeforeMs: number;
}

export interface ParsedRichText {
  plainText: string;
  tokens: RichCharToken[];
}

export const RESERVED_INLINE_TAGS = new Set(["shake", "wave", "color", "pause", "speed"]);

const RICH_TAG_REGEX =
  /\{(\/?(?:shake|wave|color|speed)(?:=[^}]+)?|pause=\d+)\}/gi;

function resolveSpeedFactor(arg: string): number | null {
  const normalized = arg.trim().toLowerCase();
  if (normalized === "slow" || normalized === "lento") return 2.35;
  if (normalized === "normal") return 1;
  if (normalized === "fast" || normalized === "rapido") return 0.42;
  const num = Number(normalized);
  if (!Number.isNaN(num) && num > 0 && num <= 10) {
    return num;
  }
  return null;
}

/**
 * Remove todas as tags inline de efeito de texto (`{shake}`, `{color=...}`, `{pause=...}`, etc.)
 * para exibição limpa no Histórico (Backlog) e nos resumos de Save/Load.
 */
export function stripRichTextTags(input?: string): string {
  if (!input) return "";
  return input.replace(RICH_TAG_REGEX, "");
}

/**
 * Converte uma string com tags inline em uma lista linear de caracteres estilizados
 * pronta para o typewriter da caixa de diálogo.
 */
export function parseRichText(input?: string): ParsedRichText {
  if (!input) {
    return { plainText: "", tokens: [] };
  }

  const tokens: RichCharToken[] = [];
  let plainText = "";

  let shakeDepth = 0;
  let waveDepth = 0;
  const colorStack: string[] = [];
  const speedStack: number[] = [];
  let pendingPauseMs = 0;

  let lastIndex = 0;
  RICH_TAG_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;

  const pushTextChunk = (chunk: string) => {
    if (!chunk) return;
    const activeColor = colorStack.length > 0 ? colorStack[colorStack.length - 1] : null;
    const activeSpeed = speedStack.length > 0 ? speedStack[speedStack.length - 1] : 1;

    for (const ch of chunk) {
      tokens.push({
        char: ch,
        shake: shakeDepth > 0,
        wave: waveDepth > 0,
        color: activeColor,
        speedFactor: activeSpeed,
        pauseBeforeMs: pendingPauseMs
      });
      plainText += ch;
      pendingPauseMs = 0;
    }
  };

  while ((match = RICH_TAG_REGEX.exec(input)) !== null) {
    if (match.index > lastIndex) {
      pushTextChunk(input.slice(lastIndex, match.index));
    }

    const rawBody = match[1].trim();
    const lowerBody = rawBody.toLowerCase();

    if (lowerBody === "shake") {
      shakeDepth += 1;
    } else if (lowerBody === "/shake") {
      shakeDepth = Math.max(0, shakeDepth - 1);
    } else if (lowerBody === "wave") {
      waveDepth += 1;
    } else if (lowerBody === "/wave") {
      waveDepth = Math.max(0, waveDepth - 1);
    } else if (lowerBody.startsWith("color=")) {
      const colorValue = rawBody.slice("color=".length).trim();
      if (colorValue) {
        colorStack.push(colorValue);
      }
    } else if (lowerBody === "/color") {
      if (colorStack.length > 0) colorStack.pop();
    } else if (lowerBody.startsWith("speed=")) {
      const speedArg = rawBody.slice("speed=".length);
      const factor = resolveSpeedFactor(speedArg);
      if (factor !== null) {
        speedStack.push(factor);
      }
    } else if (lowerBody === "/speed") {
      if (speedStack.length > 0) speedStack.pop();
    } else if (lowerBody.startsWith("pause=")) {
      const ms = Number(rawBody.slice("pause=".length));
      if (!Number.isNaN(ms) && ms > 0) {
        pendingPauseMs += Math.min(10000, Math.round(ms));
      }
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < input.length) {
    pushTextChunk(input.slice(lastIndex));
  }

  return { plainText, tokens };
}

/**
 * Valida se há tags inline abertas e não fechadas ou valores inválidos em `speed=`.
 */
export function validateRichTextSyntax(input?: string): string[] {
  if (!input) return [];
  const issues: string[] = [];

  let shakeDepth = 0;
  let waveDepth = 0;
  let colorDepth = 0;
  let speedDepth = 0;

  RICH_TAG_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = RICH_TAG_REGEX.exec(input)) !== null) {
    const rawBody = match[1].trim();
    const lowerBody = rawBody.toLowerCase();

    if (lowerBody === "shake") {
      shakeDepth += 1;
    } else if (lowerBody === "/shake") {
      if (shakeDepth === 0) issues.push("Tag '{/shake}' sem '{shake}' correspondente.");
      else shakeDepth -= 1;
    } else if (lowerBody === "wave") {
      waveDepth += 1;
    } else if (lowerBody === "/wave") {
      if (waveDepth === 0) issues.push("Tag '{/wave}' sem '{wave}' correspondente.");
      else waveDepth -= 1;
    } else if (lowerBody.startsWith("color=")) {
      colorDepth += 1;
    } else if (lowerBody === "/color") {
      if (colorDepth === 0) issues.push("Tag '{/color}' sem '{color=...}' correspondente.");
      else colorDepth -= 1;
    } else if (lowerBody.startsWith("speed=")) {
      const factor = resolveSpeedFactor(rawBody.slice("speed=".length));
      if (factor === null) {
        issues.push(`Valor inválido em '{${rawBody}}' (use slow, normal, fast ou número).`);
      }
      speedDepth += 1;
    } else if (lowerBody === "/speed") {
      if (speedDepth === 0) issues.push("Tag '{/speed}' sem '{speed=...}' correspondente.");
      else speedDepth -= 1;
    }
  }

  if (shakeDepth > 0) issues.push("Tag '{shake}' aberta e não fechada com '{/shake}'.");
  if (waveDepth > 0) issues.push("Tag '{wave}' aberta e não fechada com '{/wave}'.");
  if (colorDepth > 0) issues.push("Tag '{color=...}' aberta e não fechada com '{/color}'.");
  if (speedDepth > 0) issues.push("Tag '{speed=...}' aberta e não fechada com '{/speed}'.");

  return issues;
}
