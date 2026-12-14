import { useEffect, useRef, type CSSProperties } from "react";
import type { BacklogEntry } from "@/engine/interpreter";
import { stripRichTextTags } from "@/engine/richText";

interface BacklogModalProps {
  history: BacklogEntry[];
  onClose: () => void;
}

export default function BacklogModal({ history, onClose }: BacklogModalProps) {
  const listRef = useRef<HTMLDivElement | null>(null);

  // Rola automaticamente até a fala mais recente ao abrir o histórico
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, []);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Histórico de Diálogos"
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-card modal-card-wide">
        <div className="modal-header">
          <h2 className="modal-title">Histórico de Diálogos</h2>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div ref={listRef} className="backlog-list">
          {history.length === 0 ? (
            <p className="backlog-empty">Nenhuma fala registrada nesta sessão ainda.</p>
          ) : (
            history.map((item) => {
              const isChoice = item.kind === "choice";
              const hasSpeaker = Boolean(item.speaker && item.speaker.trim());

              return (
                <div
                  key={item.id}
                  className={`backlog-item ${isChoice ? "is-choice" : ""}`}
                >
                  {hasSpeaker && (
                    <span
                      className="backlog-speaker"
                      style={{ "--speaker-color": item.color } as CSSProperties}
                    >
                      {isChoice ? `▸ ${item.speaker}` : item.speaker}
                    </span>
                  )}
                  <p className={`backlog-text ${!hasSpeaker ? "is-narration" : ""}`}>
                    {stripRichTextTags(item.text)}
                  </p>
                </div>
              );
            })
          )}
        </div>

        <div className="modal-footer is-end">
          <button type="button" className="modal-primary-action" onClick={onClose}>
            Voltar ao Jogo
          </button>
        </div>
      </div>
    </div>
  );
}
