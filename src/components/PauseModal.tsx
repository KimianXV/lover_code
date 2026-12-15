interface PauseModalProps {
  onResume: () => void;
  onOpenSave: () => void;
  onOpenLoad: () => void;
  onOpenBacklog: () => void;
  onOpenGallery: () => void;
  onOpenSettings: () => void;
  onRestartStory: () => void;
  onReturnToTitle: () => void;
}

export default function PauseModal({
  onResume,
  onOpenSave,
  onOpenLoad,
  onOpenBacklog,
  onOpenGallery,
  onOpenSettings,
  onRestartStory,
  onReturnToTitle
}: PauseModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Menu de Pausa"
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) {
          onResume();
        }
      }}
    >
      <div className="modal-card modal-card-compact">
        <div className="modal-header">
          <h2 className="modal-title">Jogo Pausado</h2>
          <span className="modal-esc-hint">ESC</span>
        </div>

        <div className="modal-actions-stack">
          <button type="button" className="menu-primary-btn" onClick={onResume}>
            <span>Continuar Jogo</span>
            <span className="menu-btn-hint">▸</span>
          </button>

          <button type="button" className="menu-primary-btn" onClick={onOpenSave}>
            <span>Salvar Jogo</span>
            <span className="menu-btn-hint">💾</span>
          </button>

          <button type="button" className="menu-primary-btn" onClick={onOpenLoad}>
            <span>Carregar Jogo</span>
            <span className="menu-btn-hint">📂</span>
          </button>

          <button type="button" className="menu-primary-btn" onClick={onOpenBacklog}>
            <span>Histórico</span>
            <span className="menu-btn-hint">☰</span>
          </button>

          <button type="button" className="menu-primary-btn" onClick={onOpenGallery}>
            <span>Galeria de CGs</span>
            <span className="menu-btn-hint">🖼</span>
          </button>

          <button type="button" className="menu-primary-btn" onClick={onOpenSettings}>
            <span>Configurações</span>
            <span className="menu-btn-hint">⚙</span>
          </button>

          <button type="button" className="menu-primary-btn" onClick={onRestartStory}>
            <span>Reiniciar História</span>
            <span className="menu-btn-hint">↺</span>
          </button>

          <button
            type="button"
            className="menu-primary-btn is-secondary"
            onClick={onReturnToTitle}
          >
            <span>Tela de Título</span>
            <span className="menu-btn-hint">⌂</span>
          </button>
        </div>
      </div>
    </div>
  );
}
