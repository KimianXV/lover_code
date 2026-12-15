import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref
} from "react";
import type { ActiveDialogueLine } from "@/engine/interpreter";
import { parseRichText, type RichCharToken } from "@/engine/richText";
import { computeAutoAdvanceDelayMs } from "@/engine/saveSystem";

export interface DialogueBoxHandle {
  triggerAdvanceOrComplete: () => void;
  isTyping: boolean;
}

interface DialogueBoxProps {
  line: ActiveDialogueLine | null;
  typingSpeedMs?: number;
  autoMode: boolean;
  skipMode: boolean;
  isCurrentLineRead: boolean;
  isPausedOrBlocked: boolean;
  onVoiceBlip?: (charKey: string) => void;
  onAdvance: () => void;
  onToggleAuto: () => void;
  onToggleSkip: () => void;
  onStopSkipUnread: () => void;
  onOpenBacklog: () => void;
  onOpenSave: () => void;
  onOpenLoad: () => void;
  onQuickSave?: () => void;
  onQuickLoad?: () => void;
  onHideUi?: () => void;
  hasQuickSave?: boolean;
  ref?: Ref<DialogueBoxHandle>;
}

function renderRichTokens(tokens: RichCharToken[], count: number): ReactNode {
  const visible = tokens.slice(0, count);
  if (visible.length === 0) return null;

  const nodes: ReactNode[] = [];
  let idx = 0;

  while (idx < visible.length) {
    const tok = visible[idx];

    // Trecho simples sem animação por letra (apenas texto plano ou cor)
    if (!tok.shake && !tok.wave) {
      let plainRun = tok.char;
      const runColor = tok.color;
      let next = idx + 1;
      while (
        next < visible.length &&
        !visible[next].shake &&
        !visible[next].wave &&
        visible[next].color === runColor
      ) {
        plainRun += visible[next].char;
        next += 1;
      }

      if (runColor) {
        nodes.push(
          <span key={`p-${idx}`} style={{ color: runColor }}>
            {plainRun}
          </span>
        );
      } else {
        nodes.push(plainRun);
      }
      idx = next;
      continue;
    }

    // Espaço em branco entre palavras animadas permanece quebrável normalmente
    if (/\s/.test(tok.char)) {
      nodes.push(tok.char);
      idx += 1;
      continue;
    }

    // Agrupa caracteres não-espaço em uma palavra indivisível (.rt-word) para não quebrar no meio
    const wordChars: Array<{ token: RichCharToken; globalIdx: number }> = [];
    let next = idx;
    while (
      next < visible.length &&
      (visible[next].shake || visible[next].wave) &&
      !/\s/.test(visible[next].char)
    ) {
      wordChars.push({ token: visible[next], globalIdx: next });
      next += 1;
    }

    nodes.push(
      <span key={`w-${idx}`} className="rt-word">
        {wordChars.map(({ token, globalIdx }) => {
          const cls = [
            "rt-char",
            token.shake ? "is-shake" : "",
            token.wave ? "is-wave" : ""
          ]
            .filter(Boolean)
            .join(" ");

          const charStyle = {
            "--rt-i": globalIdx,
            ...(token.color ? { color: token.color } : {})
          } as CSSProperties;

          return (
            <span key={globalIdx} className={cls} style={charStyle}>
              {token.char}
            </span>
          );
        })}
      </span>
    );

    idx = next;
  }

  return nodes;
}

export default function DialogueBox({
  line,
  typingSpeedMs = 28,
  autoMode,
  skipMode,
  isCurrentLineRead,
  isPausedOrBlocked,
  onVoiceBlip,
  onAdvance,
  onToggleAuto,
  onToggleSkip,
  onStopSkipUnread,
  onOpenBacklog,
  onOpenSave,
  onOpenLoad,
  onQuickSave,
  onQuickLoad,
  onHideUi,
  hasQuickSave = false,
  ref
}: DialogueBoxProps) {
  const fullText = line?.text || "";
  const parsed = useMemo(() => parseRichText(fullText), [fullText]);
  const totalChars = parsed.tokens.length;

  const [displayedCount, setDisplayedCount] = useState(0);

  // Reinicia contador ao entrar em uma nova fala (ou exibe tudo imediatamente em modo instantâneo/skip)
  useEffect(() => {
    if (!line || totalChars === 0 || typingSpeedMs <= 0 || (skipMode && isCurrentLineRead)) {
      setDisplayedCount(totalChars);
      return;
    }
    setDisplayedCount(0);
  }, [line, totalChars, typingSpeedMs, skipMode, isCurrentLineRead]);

  // Avança letra por letra respeitando {pause=...}, {speed=...} e disparando blips de voz
  useEffect(() => {
    if (
      !line ||
      isPausedOrBlocked ||
      typingSpeedMs <= 0 ||
      (skipMode && isCurrentLineRead) ||
      displayedCount >= totalChars
    ) {
      return undefined;
    }

    const nextToken = parsed.tokens[displayedCount];
    const charDelay = Math.max(4, Math.round(typingSpeedMs * nextToken.speedFactor));
    const totalDelay = nextToken.pauseBeforeMs + charDelay;

    const timer = setTimeout(() => {
      setDisplayedCount((prev) => Math.min(totalChars, prev + 1));
      if (line.charKey && /[\p{L}\p{N}]/u.test(nextToken.char)) {
        onVoiceBlip?.(line.charKey);
      }
    }, totalDelay);

    return () => clearTimeout(timer);
  }, [
    line,
    parsed.tokens,
    displayedCount,
    totalChars,
    typingSpeedMs,
    isPausedOrBlocked,
    skipMode,
    isCurrentLineRead,
    onVoiceBlip
  ]);

  const isTyping = Boolean(line) && displayedCount < totalChars;

  // Modo Pular (Skip): avança rapidamente apenas falas já lidas anteriormente
  useEffect(() => {
    if (!skipMode || !line || isPausedOrBlocked) return undefined;

    if (!isCurrentLineRead) {
      onStopSkipUnread();
      return undefined;
    }

    const timer = setTimeout(() => {
      onAdvance();
    }, 110);

    return () => clearTimeout(timer);
  }, [skipMode, line, isCurrentLineRead, isPausedOrBlocked, onAdvance, onStopSkipUnread]);

  // Modo Auto: aguarda tempo de leitura após terminar a digitação e avança sozinho
  useEffect(() => {
    if (!autoMode || skipMode || !line || isTyping || isPausedOrBlocked) {
      return undefined;
    }

    const delay = computeAutoAdvanceDelayMs(fullText);
    const timer = setTimeout(() => {
      onAdvance();
    }, delay);

    return () => clearTimeout(timer);
  }, [autoMode, skipMode, line, isTyping, isPausedOrBlocked, fullText, onAdvance]);

  const triggerAdvanceOrComplete = useCallback(() => {
    if (!line) return;
    if (isTyping) {
      setDisplayedCount(totalChars);
    } else {
      onAdvance();
    }
  }, [line, isTyping, totalChars, onAdvance]);

  useImperativeHandle(
    ref,
    () => ({
      triggerAdvanceOrComplete,
      isTyping
    }),
    [triggerAdvanceOrComplete, isTyping]
  );

  if (!line) {
    return <div id="layer-dialogue" className="layer" />;
  }

  const hasSpeaker = Boolean(line.speaker && line.speaker.trim());
  const nameStyle = hasSpeaker
    ? ({ "--speaker-color": line.color || "#ff6fa5" } as CSSProperties)
    : undefined;

  return (
    <div id="layer-dialogue" className="layer">
      <div
        id="dialogue-box"
        className={`dialogue-box ${hasSpeaker ? "" : "is-narration"}`}
        role="region"
        aria-live="polite"
        aria-label="Caixa de diálogo"
      >
        <div
          id="dialogue-name"
          className={`dialogue-name ${hasSpeaker ? "" : "is-empty"}`}
          style={nameStyle}
        >
          {line.speaker}
        </div>

        {/* Barra rápida estilo Visual Novel na borda superior direita da caixa */}
        <div
          className="vn-quick-bar"
          role="toolbar"
          aria-label="Controles rápidos de diálogo"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className={`vn-quick-btn ${autoMode ? "is-active" : ""}`}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleAuto();
            }}
            title="Modo Automático (Tecla A)"
          >
            Auto
          </button>
          <button
            type="button"
            className={`vn-quick-btn ${skipMode ? "is-active" : ""}`}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleSkip();
            }}
            title="Pular texto já lido (Tecla S)"
          >
            Pular
          </button>
          <button
            type="button"
            className="vn-quick-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenBacklog();
            }}
            title="Histórico de falas (Tecla L)"
          >
            Histórico
          </button>
          <button
            type="button"
            className="vn-quick-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSave();
            }}
            title="Salvar progresso"
          >
            Salvar
          </button>
          <button
            type="button"
            className="vn-quick-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenLoad();
            }}
            title="Carregar progresso"
          >
            Carregar
          </button>
          {onQuickSave && (
            <button
              type="button"
              className="vn-quick-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onQuickSave();
              }}
              title="Quick Save instantâneo (Tecla F5)"
            >
              Q.Save
            </button>
          )}
          {onQuickLoad && (
            <button
              type="button"
              className="vn-quick-btn"
              disabled={!hasQuickSave}
              onClick={(e) => {
                e.currentTarget.blur();
                onQuickLoad();
              }}
              title="Quick Load instantâneo (Tecla F9)"
            >
              Q.Load
            </button>
          )}
          {onHideUi && (
            <button
              type="button"
              className="vn-quick-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onHideUi();
              }}
              title="Esconder interface para apreciar o cenário/CG (Tecla H)"
            >
              👁 UI
            </button>
          )}
        </div>

        <div id="dialogue-text" className="dialogue-text">
          {renderRichTokens(parsed.tokens, displayedCount)}
        </div>

        <div
          id="dialogue-next"
          className={`dialogue-next ${isTyping ? "is-hidden" : ""}`}
          aria-hidden="true"
        >
          <span>{autoMode ? "⟳" : "▼"}</span>
        </div>
      </div>
    </div>
  );
}
