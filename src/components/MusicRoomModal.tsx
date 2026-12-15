import { useEffect, useState } from "react";
import { AUDIO_DATA } from "@/data";

interface MusicTrackItem {
  id: string;
  title: string;
  sceneHint: string;
  fallbackDuration: string;
}

const FEATURED_TRACKS: MusicTrackItem[] = [
  {
    id: "city",
    title: "Pulso de Webópolis",
    sceneHint: "Chegada e avenidas da Cidade Grande",
    fallbackDuration: "01:32"
  },
  {
    id: "html_css",
    title: "Laços de Localhost",
    sceneHint: "Manhã aconchegante com Heather Marshall & Criss",
    fallbackDuration: "01:41"
  },
  {
    id: "dream",
    title: "O Sonho em Cascata",
    sceneHint: "Abertura e vazio etéreo do sonho de Criss",
    fallbackDuration: "01:56"
  },
  {
    id: "inspiring",
    title: "Compilação Conjunta",
    sceneHint: "Determinação do trio durante a queda do servidor",
    fallbackDuration: "02:38"
  },
  {
    id: "js_encounter",
    title: "Encontro Assíncrono",
    sceneHint: "Esbarrão do café e noite no loft de Jared Scott",
    fallbackDuration: "01:03"
  }
];

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "";
  const total = Math.round(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

interface MusicRoomModalProps {
  playingTrackId: string | null;
  onSelectTrack: (trackId: string | null) => void;
  onClose: () => void;
}

export default function MusicRoomModal({
  playingTrackId,
  onSelectTrack,
  onClose
}: MusicRoomModalProps) {
  const [durations, setDurations] = useState<Record<string, string>>({});

  useEffect(() => {
    if (typeof Audio === "undefined") return undefined;
    const probes: HTMLAudioElement[] = [];

    for (const item of FEATURED_TRACKS) {
      const entry = AUDIO_DATA.bgm[item.id];
      if (!entry) continue;
      try {
        const audio = new Audio();
        audio.preload = "metadata";
        audio.src = entry.src;
        audio.addEventListener(
          "loadedmetadata",
          () => {
            const formatted = formatSeconds(audio.duration);
            if (formatted) {
              setDurations((prev) => ({ ...prev, [item.id]: formatted }));
            }
          },
          { once: true }
        );
        probes.push(audio);
      } catch {
        // Usa fallbackDuration caso o ambiente não carregue metadata
      }
    }

    return () => {
      probes.forEach((a) => {
        a.src = "";
      });
    };
  }, []);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Sala de Música"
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
            <h2 className="modal-title">Sala de Música</h2>
            <span className="gallery-counter-pill">{FEATURED_TRACKS.length} trilhas</span>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="music-room-list">
          {FEATURED_TRACKS.map((track, idx) => {
            const isPlaying = playingTrackId === track.id;
            const durationText = durations[track.id] || track.fallbackDuration;

            return (
              <div
                key={track.id}
                className={`music-track-row ${isPlaying ? "is-playing" : ""}`}
              >
                <div className="music-track-number">
                  {isPlaying ? (
                    <span className="music-eq-bars" aria-label="Tocando agora">
                      <i />
                      <i />
                      <i />
                    </span>
                  ) : (
                    <span>{String(idx + 1).padStart(2, "0")}</span>
                  )}
                </div>

                <div className="music-track-meta">
                  <strong>{track.title}</strong>
                  <span>{track.sceneHint}</span>
                </div>

                <span className="music-track-duration">{durationText}</span>

                <button
                  type="button"
                  className={`ui-btn music-play-btn ${isPlaying ? "is-active" : ""}`}
                  onClick={() => onSelectTrack(isPlaying ? null : track.id)}
                >
                  {isPlaying ? "⏹ Parar" : "▶ Ouvir"}
                </button>
              </div>
            );
          })}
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
