import type { CSSProperties } from "react";
import { readNestedVar } from "@/engine/interpreter";

interface ChapterEndScreenProps {
  vars: Record<string, unknown>;
  unlockedCgCount: number;
  totalCgCount: number;
  onOpenGallery: () => void;
  onOpenMusicRoom: () => void;
  onOpenProfiles: () => void;
  onOpenChapterSelect: () => void;
  onReturnToTitle: () => void;
}

function describeDepartureMood(val: unknown): string {
  if (val === "confiante") return "Sorriu confiante por embarcar ao lado de Heather Marshall.";
  if (val === "ansiosa") return "Embarcou preocupada com os padrões rígidos da Cidade Grande.";
  if (val === "brincalhona") return "Garantiu um pão quentinho da cesta antes de fechar as malas.";
  return "Partiu de Localhost rumo a uma nova jornada.";
}

function describeCap1Choice(val: unknown): string {
  if (val === "js") return "Pediu ajuda a Jared Scott para navegar pelas ruas de Webópolis.";
  if (val === "html") return "Agradeceu a Jared, mas reafirmou a confiança na proteção de Heather.";
  return "Cruzou caminhos com Jared Scott na praça central.";
}

function describeCap2Partner(val: unknown): string {
  if (val === "js") return "Correu para os monitores de Jared Scott para destacar as rotas críticas.";
  if (val === "html") return "Firmou os painéis estruturais ao lado de Heather Marshall.";
  if (val === "ambos") return "Dividiu sua folha de estilos em duas frentes conectando Heather e Jared.";
  return "Ajudou a estabilizar o Setor Leste.";
}

function affinityStatusLabel(score: number): string {
  if (score >= 4) return "Conexão Forte ♥";
  if (score >= 2) return "Laço Crescente";
  if (score >= 1) return "Simpatia Inicial";
  return "Neutro";
}

export default function ChapterEndScreen({
  vars,
  unlockedCgCount,
  totalCgCount,
  onOpenGallery,
  onOpenMusicRoom,
  onOpenProfiles,
  onOpenChapterSelect,
  onReturnToTitle
}: ChapterEndScreenProps) {
  const htmlScore = Number(readNestedVar(vars, "affection.html")) || 0;
  const jsScore = Number(readNestedVar(vars, "affection.js")) || 0;

  const htmlPct = Math.min(100, Math.max(8, Math.round((htmlScore / 5) * 100)));
  const jsPct = Math.min(100, Math.max(8, Math.round((jsScore / 4) * 100)));

  return (
    <div
      id="layer-chapter-end"
      className="layer chapter-end-screen"
      role="region"
      aria-label="Fim do Capítulo 2 — Continua"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="chapter-end-card">
        <header className="chapter-end-header">
          <span className="chapter-end-tag">&lt;build status=&quot;CHAPTER_2_COMPLETE&quot; /&gt;</span>
          <h2>Continua...</h2>
          <p>Você concluiu os capítulos disponíveis até o momento em Lover Code!</p>
        </header>

        <div className="chapter-end-columns">
          {/* Resumo das Escolhas */}
          <section className="end-summary-panel">
            <h3>✦ Suas Escolhas na Jornada</h3>
            <ul className="end-choices-list">
              <li>
                <strong>Prólogo • Partida de Localhost</strong>
                <span>{describeDepartureMood(vars.humorPartida)}</span>
              </li>
              <li>
                <strong>Cap. 1 • Esbarrão em Webópolis</strong>
                <span>{describeCap1Choice(vars.cap1Escolha)}</span>
              </li>
              <li>
                <strong>Cap. 2 • Colapso no Setor Leste</strong>
                <span>{describeCap2Partner(vars.cap2Parceiro)}</span>
              </li>
            </ul>
          </section>

          {/* Afeição + Prévia */}
          <section className="end-summary-panel">
            <h3>♥ Afeição Acumulada</h3>

            <div className="end-affinity-item">
              <div className="end-affinity-top">
                <strong>Heather Marshall (HTML)</strong>
                <span>
                  {htmlScore} pts • {affinityStatusLabel(htmlScore)}
                </span>
              </div>
              <div className="end-affinity-bar">
                <div
                  className="end-affinity-fill is-html"
                  style={{ "--aff-pct": `${htmlPct}%` } as CSSProperties}
                />
              </div>
            </div>

            <div className="end-affinity-item">
              <div className="end-affinity-top">
                <strong>Jared Scott (JavaScript)</strong>
                <span>
                  {jsScore} pts • {affinityStatusLabel(jsScore)}
                </span>
              </div>
              <div className="end-affinity-bar">
                <div
                  className="end-affinity-fill is-js"
                  style={{ "--aff-pct": `${jsPct}%` } as CSSProperties}
                />
              </div>
            </div>

            <div className="end-teaser-box">
              <strong>Prévia do que vem por aí:</strong>
              <p>
                As repercussões do apagão no Setor Leste, a inauguração do estúdio de Criss e
                Heather e novas madrugadas assíncronas ao lado de Jared Scott em Webópolis.
              </p>
            </div>
          </section>
        </div>

        <footer className="chapter-end-actions">
          <button type="button" className="ui-btn" onClick={onOpenGallery}>
            🖼 Galeria ({unlockedCgCount}/{totalCgCount})
          </button>
          <button type="button" className="ui-btn" onClick={onOpenMusicRoom}>
            🎵 Sala de Música
          </button>
          <button type="button" className="ui-btn" onClick={onOpenProfiles}>
            🪪 Perfis
          </button>
          <button type="button" className="ui-btn" onClick={onOpenChapterSelect}>
            📑 Capítulos
          </button>
          <button type="button" className="modal-primary-action" onClick={onReturnToTitle}>
            Voltar à Tela de Título ⌂
          </button>
        </footer>
      </div>
    </div>
  );
}
