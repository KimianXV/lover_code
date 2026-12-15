interface TitleScreenProps {
  hasSavedGame: boolean;
  isStoryCompletedOnce: boolean;
  unlockedCgCount: number;
  totalCgCount: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onNewGame: () => void;
  onContinue: () => void;
  onOpenLoad: () => void;
  onOpenChapterSelect: () => void;
  onOpenGallery: () => void;
  onOpenMusicRoom: () => void;
  onOpenProfiles: () => void;
  onOpenSettings: () => void;
  onOpenCredits: () => void;
}

export default function TitleScreen({
  hasSavedGame,
  isStoryCompletedOnce,
  unlockedCgCount,
  totalCgCount,
  isMuted,
  onToggleMute,
  onNewGame,
  onContinue,
  onOpenLoad,
  onOpenChapterSelect,
  onOpenGallery,
  onOpenMusicRoom,
  onOpenProfiles,
  onOpenSettings,
  onOpenCredits
}: TitleScreenProps) {
  return (
    <div id="layer-title" className="layer title-screen" onClick={(e) => e.stopPropagation()}>
      <div className="title-bg-deco" aria-hidden="true">
        <span className="deco-code c1">{"<html>"}</span>
        <span className="deco-code c2">{".heart { display: flex; }"}</span>
        <span className="deco-code c3">{"await love()"}</span>
        <span className="deco-code c4">{"</html>"}</span>
      </div>

      <button
        type="button"
        className="ui-btn title-mute-btn"
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleMute();
        }}
        title={isMuted ? "Reativar som" : "Silenciar som"}
      >
        {isMuted ? "🔇 Sem Som" : "🔊 Áudio"}
      </button>

      <div className="title-content">
        <div className="title-header">
          <span className="title-kicker">&lt;/&gt; Visual Novel • Romance &amp; Código ♥</span>
          <h1 className="title-logo">
            Lover <span>Code</span>
          </h1>
          <p className="title-subtitle">
            Entre a nostalgia da zona rural e o ritmo assíncrono da cidade grande.
          </p>
        </div>

        <nav className="title-menu" aria-label="Menu principal">
          <button type="button" className="menu-primary-btn" onClick={onNewGame}>
            <span>Novo Jogo</span>
            <span className="menu-btn-hint">▸</span>
          </button>

          <button
            type="button"
            className="menu-primary-btn"
            disabled={!hasSavedGame}
            onClick={onContinue}
            title={hasSavedGame ? "Retomar o save mais recente" : "Nenhum progresso salvo ainda"}
          >
            <span>Continuar</span>
            <span className="menu-btn-hint">{hasSavedGame ? "▸" : "—"}</span>
          </button>

          <button
            type="button"
            className="menu-primary-btn"
            disabled={!hasSavedGame}
            onClick={onOpenLoad}
            title="Escolher um slot salvo para carregar"
          >
            <span>Carregar Jogo</span>
            <span className="menu-btn-hint">📂</span>
          </button>

          <div className="title-extras-grid" role="group" aria-label="Extras e Capítulos">
            <button
              type="button"
              className="title-extra-chip"
              onClick={onOpenGallery}
              title="Galeria de CGs desbloqueadas"
            >
              🖼 Galeria ({unlockedCgCount}/{totalCgCount})
            </button>

            <button
              type="button"
              className="title-extra-chip"
              onClick={onOpenMusicRoom}
              title="Ouvir trilha sonora"
            >
              🎵 Músicas
            </button>

            <button
              type="button"
              className="title-extra-chip"
              onClick={onOpenProfiles}
              title="Fichas dos personagens"
            >
              🪪 Perfis
            </button>

            <button
              type="button"
              className="title-extra-chip"
              onClick={onOpenChapterSelect}
              title={
                isStoryCompletedOnce
                  ? "Escolher capítulo para iniciar"
                  : "Conclua o Capítulo 2 uma vez para liberar"
              }
            >
              {isStoryCompletedOnce ? "📑 Capítulos" : "🔒 Capítulos"}
            </button>
          </div>

          <div className="title-bottom-row">
            <button type="button" className="title-extra-chip" onClick={onOpenSettings}>
              ⚙ Configurações
            </button>
            <button type="button" className="title-extra-chip" onClick={onOpenCredits}>
              ✦ Créditos
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
