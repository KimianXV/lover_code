interface CreditsModalProps {
  onClose: () => void;
}

export default function CreditsModal({ onClose }: CreditsModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Créditos"
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 className="modal-title">Créditos</h2>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="credits-body">
          <div className="credits-section">
            <h3>Lover Code</h3>
            <p>Uma visual novel sobre folhas de estilo, tags de infância e promessas assíncronas.</p>
          </div>

          <div className="credits-grid">
            <div className="credits-card">
              <span className="credits-badge is-css">.css</span>
              <strong>Criss</strong>
              <span>Protagonista sonhadora (CSS)</span>
            </div>
            <div className="credits-card">
              <span className="credits-badge is-html">&lt;html&gt;</span>
              <strong>Heather Marshall</strong>
              <span>Amigo da zona rural (HTML)</span>
            </div>
            <div className="credits-card">
              <span className="credits-badge is-js">fn()</span>
              <strong>Jared Scott</strong>
              <span>Veterano da cidade (JavaScript)</span>
            </div>
          </div>

          <div className="credits-section credits-tech">
            <span>Desenvolvido com React, TypeScript, Vite e CSS puro.</span>
          </div>
        </div>

        <div className="modal-footer is-end">
          <button type="button" className="modal-primary-action" onClick={onClose}>
            Voltar
          </button>
        </div>
      </div>
    </div>
  );
}
