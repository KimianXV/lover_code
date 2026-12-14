import type { AudioCatalog, AudioEntry } from "@/schemas/storySchema";

export function computeEffectiveAudioVolume(
  sliderPercent: number,
  entry?: AudioEntry,
  muted = false
): number {
  if (muted) return 0;
  const clampedPercent = Math.max(0, Math.min(100, sliderPercent));
  const base = entry?.baseVolume ?? 0.75;
  return Math.max(0, Math.min(1, (clampedPercent / 100) * base));
}

export function resolveActiveBgmTrack(params: {
  screen: "title" | "playing";
  background: string;
  bgmOverride: string | null;
  catalog: AudioCatalog;
}): string | null {
  if (params.screen === "title") {
    return params.catalog.bgm.title ? "title" : null;
  }

  if (params.bgmOverride === "stop") {
    return null;
  }

  if (params.bgmOverride && params.catalog.bgm[params.bgmOverride]) {
    return params.bgmOverride;
  }

  const mapped = params.catalog.sceneBgmDefaults?.[params.background];
  if (mapped && params.catalog.bgm[mapped]) {
    return mapped;
  }

  return null;
}

/**
 * Gerenciador de Áudio (BGM com loop e crossfade + SFX sobrepostos).
 */
export class AudioManager {
  private catalog: AudioCatalog;
  private bgmVolumePercent = 70;
  private sfxVolumePercent = 80;
  private muted = false;

  private currentTrackId: string | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private fadingOutAudios = new Set<HTMLAudioElement>();
  private fadeIntervals = new Set<ReturnType<typeof setInterval>>();
  private unlockListenerAttached = false;

  constructor(catalog: AudioCatalog) {
    this.catalog = catalog;
  }

  public setSettings(bgmVolume: number, sfxVolume: number, muted = this.muted): void {
    this.bgmVolumePercent = bgmVolume;
    this.sfxVolumePercent = sfxVolume;
    this.muted = muted;

    if (this.currentAudio && this.currentTrackId) {
      const entry = this.catalog.bgm[this.currentTrackId];
      this.currentAudio.volume = computeEffectiveAudioVolume(
        this.bgmVolumePercent,
        entry,
        this.muted
      );
    }
  }

  public setMuted(muted: boolean): void {
    this.setSettings(this.bgmVolumePercent, this.sfxVolumePercent, muted);
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureAutoplayUnlock(): void {
    if (this.unlockListenerAttached || typeof window === "undefined") return;
    this.unlockListenerAttached = true;

    const tryResume = () => {
      if (this.currentAudio && this.currentAudio.paused && this.currentTrackId) {
        this.currentAudio.play().catch(() => {
          // Permanece aguardando próxima interação válida
        });
      }
      window.removeEventListener("pointerdown", tryResume);
      window.removeEventListener("keydown", tryResume);
      this.unlockListenerAttached = false;
    };

    window.addEventListener("pointerdown", tryResume, { once: true });
    window.addEventListener("keydown", tryResume, { once: true });
  }

  /**
   * Troca a música de fundo com loop contínuo e crossfade suave.
   */
  public playBgm(trackId: string | null, crossfadeMs = 650): void {
    if (typeof Audio === "undefined") return;
    if (trackId === this.currentTrackId) return;

    const outgoing = this.currentAudio;
    this.currentTrackId = trackId;
    this.currentAudio = null;

    if (outgoing) {
      this.fadeOutAndStop(outgoing, crossfadeMs);
    }

    if (!trackId || trackId === "stop") {
      return;
    }

    const entry = this.catalog.bgm[trackId];
    if (!entry) return;

    const incoming = new Audio(entry.src);
    incoming.loop = true;
    incoming.preload = "auto";

    const targetVolume = computeEffectiveAudioVolume(
      this.bgmVolumePercent,
      entry,
      this.muted
    );

    incoming.volume = crossfadeMs > 0 ? 0 : targetVolume;
    this.currentAudio = incoming;

    incoming.play().catch(() => {
      // Navegador bloqueou autoplay antes do primeiro clique; desbloqueia no primeiro gesto
      this.ensureAutoplayUnlock();
    });

    if (crossfadeMs > 0 && targetVolume > 0) {
      this.fadeInAudio(incoming, trackId, crossfadeMs);
    }
  }

  private fadeInAudio(audio: HTMLAudioElement, trackId: string, durationMs: number): void {
    const steps = 16;
    const stepMs = Math.max(20, Math.floor(durationMs / steps));
    let currentStep = 0;

    const timer = setInterval(() => {
      if (this.currentAudio !== audio || this.currentTrackId !== trackId) {
        clearInterval(timer);
        this.fadeIntervals.delete(timer);
        return;
      }

      currentStep += 1;
      const entry = this.catalog.bgm[trackId];
      const liveTarget = computeEffectiveAudioVolume(
        this.bgmVolumePercent,
        entry,
        this.muted
      );
      const ratio = Math.min(1, currentStep / steps);
      audio.volume = liveTarget * ratio;

      if (currentStep >= steps) {
        clearInterval(timer);
        this.fadeIntervals.delete(timer);
      }
    }, stepMs);

    this.fadeIntervals.add(timer);
  }

  private fadeOutAndStop(audio: HTMLAudioElement, durationMs: number): void {
    const startVol = audio.volume;
    if (durationMs <= 0 || startVol <= 0.01) {
      audio.pause();
      audio.currentTime = 0;
      return;
    }

    this.fadingOutAudios.add(audio);
    const steps = 14;
    const stepMs = Math.max(20, Math.floor(durationMs / steps));
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep += 1;
      const ratio = Math.max(0, 1 - currentStep / steps);
      audio.volume = startVol * ratio;

      if (currentStep >= steps) {
        clearInterval(timer);
        this.fadeIntervals.delete(timer);
        this.fadingOutAudios.delete(audio);
        audio.pause();
        audio.currentTime = 0;
      }
    }, stepMs);

    this.fadeIntervals.add(timer);
  }

  /**
   * Reproduz um efeito sonoro curto (clique, escolha, afeição).
   */
  public playSfx(sfxId: string): void {
    if (typeof Audio === "undefined" || this.muted || this.sfxVolumePercent <= 0) return;

    const entry = this.catalog.sfx[sfxId];
    if (!entry) return;

    const vol = computeEffectiveAudioVolume(this.sfxVolumePercent, entry, this.muted);
    if (vol <= 0) return;

    try {
      const sfx = new Audio(entry.src);
      sfx.volume = vol;
      sfx.play().catch(() => {
        // Ignora bloqueio antes de interação do usuário
      });
    } catch {
      // Ignora ambientes sem suporte a Web Audio
    }
  }

  public dispose(): void {
    this.fadeIntervals.forEach((t) => clearInterval(t));
    this.fadeIntervals.clear();
    this.fadingOutAudios.forEach((a) => a.pause());
    this.fadingOutAudios.clear();
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio = null;
    }
    this.currentTrackId = null;
  }
}
