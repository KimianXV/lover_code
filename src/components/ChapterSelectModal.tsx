interface ChapterEntry {
  id: string;
  sceneId: string;
  kicker: string;
  title: string;
  summary: string;
}

const CHAPTERS_CATALOG: ChapterEntry[] = [
  {
    id: "01_prologo",
    sceneId: "prologo_sonho",
    kicker: "Prólogo",
    title: "O Sonho em Cascata",
    summary:
      "Criss desperta de um sonho sem gravidade em Localhost e recebe de Heather Marshall a passagem de deploy para a Cidade Grande."
  },
  {
    id: "02_capitulo1",
    sceneId: "cap1_chegada",
    kicker: "Capítulo 1",
    title: "Deploy na Metrópole",
    summary:
      "O desembarque frenético nas avenidas de Webópolis e o esbarrão de café expresso com o misterioso Jared Scott."
  },
  {
    id: "03_capitulo2",
    sceneId: "cap2_loft",
    kicker: "Capítulo 2",
    title: "Conflitos de Especificidade",
    summary:
      "Uma manta !important no loft industrial de Jared Scott e a primeira compilação conjunta durante o colapso do Setor Leste."
  }
];

interface ChapterSelectModalProps {
  isUnlocked: boolean;
  onSelectChapterScene: (sceneId: string) => void;
  onClose: () => void;
}

export default function ChapterSelectModal({
  isUnlocked,
  onSelectChapterScene,
  onClose
}: ChapterSelectModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Seleção de Capítulo"
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-card modal-card-wide">
        <div className="modal-header">
          <div className="gallery-header-group">
            <h2 className="modal-title">Seleção de Capítulo</h2>
            <span className="gallery-counter-pill">
              {isUnlocked ? "Desbloqueada" : "🔒 Conclua o Cap. 2 uma vez"}
            </span>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="chapter-select-list">
          {CHAPTERS_CATALOG.map((ch) => (
            <div
              key={ch.id}
              className={`chapter-select-card ${isUnlocked ? "is-unlocked" : "is-locked"}`}
            >
              <div className="chapter-select-info">
                <span className="chapter-kicker">{ch.kicker}</span>
                <h3>{ch.title}</h3>
                <p>{ch.summary}</p>
              </div>

              <button
                type="button"
                className="modal-primary-action"
                disabled={!isUnlocked}
                onClick={() => onSelectChapterScene(ch.sceneId)}
              >
                {isUnlocked ? "Iniciar ▸" : "🔒 Bloqueado"}
              </button>
            </div>
          ))}
        </div>

        <div className="modal-footer is-end">
          <button type="button" className="ui-btn" onClick={onClose}>
            Voltar
          </button>
        </div>
      </div>
    </div>
  );
}
