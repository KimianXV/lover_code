import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useState,
  type CSSProperties,
  type Ref
} from "react";
import type { ActiveDialogueLine } from "@/engine/interpreter";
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
  onAdvance: () => void;
  onToggleAuto: () => void;
  onToggleSkip: () => void;
  onStopSkipUnread: () => void;
  onOpenBacklog: () => void;
  onOpenSave: () => void;
  onOpenLoad: () => void;
  ref?: Ref<DialogueBoxHandle>;
}

export default function DialogueBox({
  line,
  typingSpeedMs = 28,
  autoMode,
  skipMode,
  isCurrentLineRead,
  isPausedOrBlocked,
  onAdvance,
  onToggleAuto,
  onToggleSkip,
  onStopSkipUnread,
  onOpenBacklog,
  onOpenSave,
  onOpenLoad,
  ref
}: DialogueBoxProps) {
  const fullText = line?.text || "";
  const [displayedCount, setDisplayedCount] = useState(0);

  // Efeito de digitação letra por letra (ou imediato se estiver pulando texto já lido)
  useEffect(() => {
    setDisplayedCount(0);

    if (!line || fullText.length === 0 || typingSpeedMs <= 0 || (skipMode && isCurrentLineRead)) {
      setDisplayedCount(fullText.length);
      return undefined;
    }

    const timer = setInterval(() => {
      setDisplayedCount((prev) => {
        if (prev + 1 >= fullText.length) {
          clearInterval(timer);
          return fullText.length;
        }
        return prev + 1;
      });
    }, typingSpeedMs);

    return () => clearInterval(timer);
  }, [line, fullText, typingSpeedMs, skipMode, isCurrentLineRead]);

  const isTyping = Boolean(line) && displayedCount < fullText.length;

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
      setDisplayedCount(fullText.length);
    } else {
      onAdvance();
    }
  }, [line, isTyping, fullText.length, onAdvance]);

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
  const visibleText = fullText.slice(0, displayedCount);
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
            title="Histórico de falas (Tecla H)"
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
        </div>

        <div id="dialogue-text" className="dialogue-text">
          {visibleText}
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
