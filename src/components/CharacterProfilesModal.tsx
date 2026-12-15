import type { CSSProperties } from "react";
import { CHARACTERS_DATA } from "@/data";

interface ProfileMeta {
  id: "css" | "html" | "js";
  fullCodeName: string;
  origin: string;
  specialty: string;
  bio: string;
  unlockHint: string;
}

const PROFILES_LIST: ProfileMeta[] = [
  {
    id: "css",
    fullCodeName: "Cascading Style Sheets",
    origin: "Zona Rural de Localhost",
    specialty: "Gradientes, Grid & Regras !important",
    bio: "Sonhadora, expressiva e irremediavelmente romântica. Pensa em cascata: às vezes se perde no próprio z-index, mas transforma qualquer ambiente cinza em arte viva.",
    unlockHint: "Disponível desde o início."
  },
  {
    id: "html",
    fullCodeName: "HyperText Markup Language",
    origin: "Zona Rural de Localhost",
    specialty: "Estrutura Inabalável & Semântica Limpa",
    bio: "Amigo de infância caloroso e leal. Sustenta o chão quando Criss ameaça sair flutuando em ideias e embarca ao lado dela rumo à metrópole.",
    unlockHint: "Desperte em Localhost no Prólogo para liberar."
  },
  {
    id: "js",
    fullCodeName: "ECMAScript / JavaScript Runtime",
    origin: "Metrópole de Webópolis",
    specialty: "Eventos Assíncronos & Rotas Críticas",
    bio: "Veterano introvertido de moletom escuro e olheiras de madrugada. Esconde um instinto ferozmente protetor por trás do sarcasmo e de xícaras de café expresso.",
    unlockHint: "Chegue a Webópolis no Capítulo 1 para liberar."
  }
];

interface CharacterProfilesModalProps {
  unlockedProfiles: Set<string>;
  currentAffection: {
    html: number;
    js: number;
  };
  onClose: () => void;
}

export default function CharacterProfilesModal({
  unlockedProfiles,
  currentAffection,
  onClose
}: CharacterProfilesModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Perfis dos Personagens"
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
            <h2 className="modal-title">Perfis dos Personagens</h2>
            <span className="gallery-counter-pill">
              {unlockedProfiles.size} / {PROFILES_LIST.length} conhecidos
            </span>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="profiles-grid">
          {PROFILES_LIST.map((meta) => {
            const charDef = CHARACTERS_DATA[meta.id];
            const isUnlocked = unlockedProfiles.has(meta.id);
            const accent = charDef?.color ?? "#ff6fa5";
            const affectionScore =
              meta.id === "html"
                ? currentAffection.html
                : meta.id === "js"
                  ? currentAffection.js
                  : null;

            return (
              <div
                key={meta.id}
                className={`profile-dossier-card ${isUnlocked ? "is-unlocked" : "is-locked"}`}
                style={{ "--profile-accent": accent } as CSSProperties}
              >
                {isUnlocked && charDef ? (
                  <>
                    <div className="profile-card-top">
                      <div className="profile-avatar-pill">
                        <span>{charDef.expressions.feliz?.face || "( • ‿ • )"}</span>
                      </div>
                      <div className="profile-title-block">
                        <span className="profile-code-chip">{charDef.code}</span>
                        <h3>{charDef.name}</h3>
                        <small>{meta.fullCodeName}</small>
                      </div>
                    </div>

                    <div className="profile-tags-row">
                      <span>📍 {meta.origin}</span>
                      <span>⚡ {meta.specialty}</span>
                    </div>

                    <p className="profile-bio">{meta.bio}</p>

                    {affectionScore !== null ? (
                      <div className="profile-affection-footer">
                        <span>♥ Afeição na sessão atual</span>
                        <strong>{affectionScore} pts</strong>
                      </div>
                    ) : (
                      <div className="profile-affection-footer is-protagonist">
                        <span>✦ Protagonista</span>
                        <strong>Folha de Estilo Principal</strong>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="profile-locked-state">
                    <span className="locked-icon">🔒</span>
                    <strong>Perfil Desconhecido</strong>
                    <p>{meta.unlockHint}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="modal-footer is-end">
          <button type="button" className="modal-primary-action" onClick={onClose}>
            Fechar Perfis
          </button>
        </div>
      </div>
    </div>
  );
}
