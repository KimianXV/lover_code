import { useEffect, useState } from "react";
import {
  DEFAULT_SETTINGS,
  textSpeedToMs,
  type GameSettings,
  type TextSpeedPreset
} from "@/engine/settings";

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onToggleFullscreen: () => void;
  onResetDefaults: () => void;
  onClose: () => void;
}

const SPEED_OPTIONS: Array<{ id: TextSpeedPreset; label: string }> = [
  { id: "lento", label: "Lento" },
  { id: "normal", label: "Normal" },
  { id: "rapido", label: "Rápido" },
  { id: "instantaneo", label: "Instantâneo" }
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
    settings.voiceVolume === DEFAULT_SETTINGS.voiceVolume;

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
      <div className="modal-card">
        <div className="modal-header">
          <h2 className="modal-title">Configurações</h2>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="settings-body">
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
              <p className="settings-hint">Expande a janela 16:9 para ocupar o monitor inteiro.</p>
            </div>
            <button
              type="button"
              className={`settings-toggle-btn ${settings.fullscreen ? "is-active" : ""}`}
              onClick={onToggleFullscreen}
            >
              {settings.fullscreen ? "Ativada" : "Desativada"}
            </button>
          </div>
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
