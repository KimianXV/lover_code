import { useState } from "react";
import CssArtCanvas from "@/components/CssArtCanvas";
import { CUTSCENES_DATA } from "@/data";
import type { CgEntry } from "@/schemas/storySchema";

interface GalleryModalProps {
  unlockedCgs: Set<string>;
  onClose: () => void;
}

export default function GalleryModal({ unlockedCgs, onClose }: GalleryModalProps) {
  const [selectedCg, setSelectedCg] = useState<CgEntry | null>(null);

  const allCgs = Object.values(CUTSCENES_DATA.cgs);
  const unlockedCount = allCgs.filter((cg) => unlockedCgs.has(cg.id)).length;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Galeria de Cenas e CGs"
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) {
          if (selectedCg) {
            setSelectedCg(null);
          } else {
            onClose();
          }
        }
      }}
    >
      <div className="modal-card modal-card-wide gallery-modal-card">
        <div className="modal-header">
          <div className="gallery-header-group">
            <h2 className="modal-title">Galeria de CGs</h2>
            <span className="gallery-counter-pill">
              {unlockedCount} / {allCgs.length} desbloqueadas
            </span>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => {
              if (selectedCg) {
                setSelectedCg(null);
              } else {
                onClose();
              }
            }}
          >
            ✕
          </button>
        </div>

        {selectedCg ? (
          <div className="gallery-lightbox">
            <div className="gallery-lightbox-frame">
              {selectedCg.src ? (
                <img
                  src={selectedCg.src}
                  alt={selectedCg.title}
                  className="gallery-lightbox-media"
                  draggable={false}
                />
              ) : selectedCg.cssScene ? (
                <CssArtCanvas preset={selectedCg.cssScene} className="gallery-lightbox-media" />
              ) : null}
            </div>

            <div className="gallery-lightbox-meta">
              <div>
                {selectedCg.chapter && (
                  <span className="gallery-chapter-tag">{selectedCg.chapter}</span>
                )}
                <h3>{selectedCg.title}</h3>
                {selectedCg.description && <p>{selectedCg.description}</p>}
              </div>

              <button
                type="button"
                className="modal-primary-action"
                onClick={() => setSelectedCg(null)}
              >
                ← Voltar à Grade
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="gallery-grid">
              {allCgs.map((cg, idx) => {
                const isUnlocked = unlockedCgs.has(cg.id);

                return (
                  <button
                    key={cg.id}
                    type="button"
                    disabled={!isUnlocked}
                    className={`gallery-thumb-card ${isUnlocked ? "is-unlocked" : "is-locked"}`}
                    onClick={() => {
                      if (isUnlocked) setSelectedCg(cg);
                    }}
                  >
                    <div className="gallery-thumb-preview">
                      {isUnlocked ? (
                        cg.src ? (
                          <img src={cg.src} alt={cg.title} draggable={false} />
                        ) : cg.cssScene ? (
                          <CssArtCanvas preset={cg.cssScene} />
                        ) : null
                      ) : (
                        <div className="gallery-locked-placeholder">
                          <span className="locked-icon">🔒</span>
                          <code>CG_{String(idx + 1).padStart(2, "0")}</code>
                        </div>
                      )}
                    </div>

                    <div className="gallery-thumb-info">
                      <strong>{isUnlocked ? cg.title : "Memória Bloqueada"}</strong>
                      <span>
                        {isUnlocked
                          ? cg.chapter || "Clique para ampliar"
                          : "Avance na história para desbloquear"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="modal-footer is-end">
              <button type="button" className="modal-primary-action" onClick={onClose}>
                Fechar Galeria
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
