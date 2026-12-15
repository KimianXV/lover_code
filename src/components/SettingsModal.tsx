import { useEffect, useState } from "react";
import {
  DEFAULT_SETTINGS,
  textSpeedToMs,
  type FontSizePreset,
  type GameSettings,
  type ShakeIntensityPreset,
  type TextSpeedPreset
} from "@/engine/settings";

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onToggleFullscreen: () => void;
  onResetDefaults: () => void;
  onClose: () => void;
}

type SettingsTab = "geral" | "acessibilidade";

const SPEED_OPTIONS: Array<{ id: TextSpeedPreset; label: string }> = [
  { id: "lento", label: "Lento" },
  { id: "normal", label: "Normal" },
  { id: "rapido", label: "Rápido" },
  { id: "instantaneo", label: "Instantâneo" }
];

const SHAKE_OPTIONS: Array<{ id: ShakeIntensityPreset; label: string }> = [
  { id: "off", label: "Desligado" },
  { id: "subtle", label: "Suave" },
  { id: "normal", label: "Normal" }
];

const FONT_OPTIONS: Array<{ id: FontSizePreset; label: string }> = [
  { id: "pequeno", label: "Pequena" },
  { id: "medio", label: "Média" },
  { id: "grande", label: "Grande" }
];

const PREVIEW_SAMPLE =
  "A velocidade do texto controla o ritmo com que cada fala aparece na caixa de diálogo ♥";

export default function SettingsModal({
  settings,
  onUpdateSettings,
  onToggleFullscreen,
  onResetDefaults,
  onClose
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>("geral");
  const [previewCount, setPreviewCount] = useState(0);
  const [previewTick, setPreviewTick] = useState(0);

  useEffect(() => {
    const ms = textSpeedToMs(settings.textSpeed);
    if (ms <= 0) {
      setPreviewCount(PREVIEW_SAMPLE.length);
      return undefined;
    }

    setPreviewCount(0);
    const timer = setInterval(() => {
      setPreviewCount((prev) => {
        if (prev + 1 >= PREVIEW_SAMPLE.length) {
          clearInterval(timer);
          return PREVIEW_SAMPLE.length;
        }
        return prev + 1;
      });
    }, ms);

    return () => clearInterval(timer);
  }, [settings.textSpeed, previewTick]);

  const isDefault =
    settings.textSpeed === DEFAULT_SETTINGS.textSpeed &&
    settings.bgmVolume === DEFAULT_SETTINGS.bgmVolume &&
    settings.sfxVolume === DEFAULT_SETTINGS.sfxVolume &&
    settings.voiceVolume === DEFAULT_SETTINGS.voiceVolume &&
    settings.reduceMotion === DEFAULT_SETTINGS.reduceMotion &&
    settings.disableFlashes === DEFAULT_SETTINGS.disableFlashes &&
    settings.shakeIntensity === DEFAULT_SETTINGS.shakeIntensity &&
    settings.fontSize === DEFAULT_SETTINGS.fontSize &&
    settings.dialogueOpacity === DEFAULT_SETTINGS.dialogueOpacity;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Configurações"
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-card modal-card-wide">
        <div className="modal-header">
          <div className="modal-tabs">
            <button
              type="button"
              className={`modal-tab-btn ${activeTab === "geral" ? "is-active" : ""}`}
              onClick={() => setActiveTab("geral")}
            >
              Áudio &amp; Leitura
            </button>
            <button
              type="button"
              className={`modal-tab-btn ${activeTab === "acessibilidade" ? "is-active" : ""}`}
              onClick={() => setActiveTab("acessibilidade")}
            >
              Acessibilidade &amp; Interface
            </button>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="settings-body">
          {activeTab === "geral" ? (
            <>
              {/* Velocidade do Texto */}
              <div className="settings-group">
                <div className="settings-row-top">
                  <span className="settings-label">Velocidade do Texto</span>
                  <button
                    type="button"
                    className="settings-replay-btn"
                    onClick={() => setPreviewTick((n) => n + 1)}
                  >
                    Testar Prévia ↺
                  </button>
                </div>
                <div className="settings-segmented">
                  {SPEED_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`segmented-btn ${settings.textSpeed === opt.id ? "is-active" : ""}`}
                      onClick={() => onUpdateSettings({ textSpeed: opt.id })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="settings-preview-box">
                  <span>{PREVIEW_SAMPLE.slice(0, previewCount)}</span>
                </div>
              </div>

              {/* Volume de Música */}
              <div className="settings-group">
                <div className="settings-row-top">
                  <label htmlFor="slider-bgm" className="settings-label">
                    Volume da Música
                  </label>
                  <span className="settings-value">{settings.bgmVolume}%</span>
                </div>
                <input
                  id="slider-bgm"
                  type="range"
                  min={0}
                  max={100}
                  value={settings.bgmVolume}
                  className="settings-slider"
                  onChange={(e) => onUpdateSettings({ bgmVolume: Number(e.target.value) })}
                />
              </div>

              {/* Volume de Efeitos */}
              <div className="settings-group">
                <div className="settings-row-top">
                  <label htmlFor="slider-sfx" className="settings-label">
                    Volume dos Efeitos
                  </label>
                  <span className="settings-value">{settings.sfxVolume}%</span>
                </div>
                <input
                  id="slider-sfx"
                  type="range"
                  min={0}
                  max={100}
                  value={settings.sfxVolume}
                  className="settings-slider"
                  onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) })}
                />
              </div>

              {/* Volume das Vozes (Blips por Personagem) */}
              <div className="settings-group">
                <div className="settings-row-top">
                  <label htmlFor="slider-voice" className="settings-label">
                    Volume das Vozes (Blips)
                  </label>
                  <span className="settings-value">{settings.voiceVolume}%</span>
                </div>
                <input
                  id="slider-voice"
                  type="range"
                  min={0}
                  max={100}
                  value={settings.voiceVolume}
                  className="settings-slider"
                  onChange={(e) => onUpdateSettings({ voiceVolume: Number(e.target.value) })}
                />
              </div>

              {/* Tela Cheia */}
              <div className="settings-group settings-inline">
                <div>
                  <span className="settings-label">Tela Cheia</span>
                  <p className="settings-hint">
                    Expande a janela 16:9 para ocupar o monitor inteiro.
                  </p>
                </div>
                <button
                  type="button"
                  className={`settings-toggle-btn ${settings.fullscreen ? "is-active" : ""}`}
                  onClick={onToggleFullscreen}
                >
                  {settings.fullscreen ? "Ativada" : "Desativada"}
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Reduzir Movimento */}
              <div className="settings-group settings-inline">
                <div>
                  <span className="settings-label">Reduzir Movimento</span>
                  <p className="settings-hint">
                    Desativa parallax, Ken Burns, partículas em movimento e animações de texto.
                  </p>
                </div>
                <button
                  type="button"
                  className={`settings-toggle-btn ${settings.reduceMotion ? "is-active" : ""}`}
                  onClick={() => onUpdateSettings({ reduceMotion: !settings.reduceMotion })}
                >
                  {settings.reduceMotion ? "Ativado" : "Desativado"}
                </button>
              </div>

              {/* Desativar Flashes e Estroboscópio (Fotossensibilidade) */}
              <div className="settings-group settings-inline">
                <div>
                  <span className="settings-label">Desativar Flashes / Estroboscópio</span>
                  <p className="settings-hint">
                    Proteção para fotossensibilidade: bloqueia clarões, glitches e luzes piscantes.
                  </p>
                </div>
                <button
                  type="button"
                  className={`settings-toggle-btn ${settings.disableFlashes ? "is-active" : ""}`}
                  onClick={() => onUpdateSettings({ disableFlashes: !settings.disableFlashes })}
                >
                  {settings.disableFlashes ? "Ativado" : "Desativado"}
                </button>
              </div>

              {/* Intensidade do Tremor */}
              <div className="settings-group">
                <div className="settings-row-top">
                  <span className="settings-label">Intensidade do Tremor de Tela</span>
                </div>
                <div className="settings-segmented">
                  {SHAKE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`segmented-btn ${settings.shakeIntensity === opt.id ? "is-active" : ""}`}
                      onClick={() => onUpdateSettings({ shakeIntensity: opt.id })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tamanho da Fonte */}
              <div className="settings-group">
                <div className="settings-row-top">
                  <span className="settings-label">Tamanho da Fonte dos Diálogos</span>
                </div>
                <div className="settings-segmented">
                  {FONT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`segmented-btn ${settings.fontSize === opt.id ? "is-active" : ""}`}
                      onClick={() => onUpdateSettings({ fontSize: opt.id })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Opacidade da Caixa de Diálogo */}
              <div className="settings-group">
                <div className="settings-row-top">
                  <label htmlFor="slider-opacity" className="settings-label">
                    Opacidade da Caixa de Diálogo
                  </label>
                  <span className="settings-value">{settings.dialogueOpacity}%</span>
                </div>
                <input
                  id="slider-opacity"
                  type="range"
                  min={40}
                  max={100}
                  value={settings.dialogueOpacity}
                  className="settings-slider"
                  onChange={(e) => onUpdateSettings({ dialogueOpacity: Number(e.target.value) })}
                />
              </div>
            </>
          )}
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="ui-btn"
            disabled={isDefault}
            onClick={onResetDefaults}
          >
            Restaurar Padrões
          </button>
          <button type="button" className="modal-primary-action" onClick={onClose}>
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
}
