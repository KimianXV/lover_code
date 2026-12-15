import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import AffectionFeedback from "@/components/AffectionFeedback";
import BackgroundLayer from "@/components/BackgroundLayer";
import BacklogModal from "@/components/BacklogModal";
import CgLayer from "@/components/CgLayer";
import ChapterEndScreen from "@/components/ChapterEndScreen";
import ChapterSelectModal from "@/components/ChapterSelectModal";
import CharacterLayer from "@/components/CharacterLayer";
import CharacterProfilesModal from "@/components/CharacterProfilesModal";
import ChoiceOverlay from "@/components/ChoiceOverlay";
import CreditsModal from "@/components/CreditsModal";
import CutscenePlayer from "@/components/CutscenePlayer";
import DialogueBox, { type DialogueBoxHandle } from "@/components/DialogueBox";
import EffectsLayer from "@/components/EffectsLayer";
import GalleryModal from "@/components/GalleryModal";
import HudLayer from "@/components/HudLayer";
import MusicRoomModal from "@/components/MusicRoomModal";
import PauseModal from "@/components/PauseModal";
import SaveLoadModal from "@/components/SaveLoadModal";
import SettingsModal from "@/components/SettingsModal";
import TitleCardOverlay from "@/components/TitleCardOverlay";
import TitleScreen from "@/components/TitleScreen";
import { AUDIO_DATA, CUTSCENES_DATA, STORY_DATA } from "@/data";
import { AudioManager, resolveActiveBgmTrack } from "@/engine/audioManager";
import {
  readNestedVar,
  type ActiveChoiceOption,
  type FxTriggerEvent
} from "@/engine/interpreter";
import {
  AUTOSAVE_SLOT_ID,
  QUICKSAVE_SLOT_ID,
  deleteSaveSlot,
  getMostRecentSave,
  loadAllSaves,
  loadReadLines,
  loadStoryCompletedOnce,
  loadUnlockedCgs,
  loadUnlockedProfiles,
  markStoryCompletedOnce,
  saveReadLines,
  saveToSlot,
  unlockCgIds,
  unlockProfileIds,
  type SaveSlotsMap
} from "@/engine/saveSystem";
import {
  DEFAULT_SETTINGS,
  fontSizeToScale,
  loadSettings,
  normalizeSettings,
  saveSettings,
  textSpeedToMs,
  type GameSettings
} from "@/engine/settings";
import { useStoryEngine } from "@/engine/useStoryEngine";

type ScreenMode = "title" | "playing";
type ActiveModal =
  | "pause"
  | "settings"
  | "credits"
  | "save"
  | "load"
  | "backlog"
  | "gallery"
  | "music"
  | "profiles"
  | "chapters"
  | null;
type ModalOrigin = "title" | "playing" | "pause";

export default function App() {
  const {
    engineState,
    currentScene,
    waitingType,
    background,
    bgmOverride,
    characters,
    lastExitAnims,
    dialogueLine,
    choiceMenu,
    activeWait,
    activeTitleCard,
    activeCutsceneId,
    activeCg,
    activeOverlays,
    activeFilter,
    camera,
    affectionEvents,
    sfxEvents,
    fxEvents,
    noticeEvents,
    history,
    vars,
    setBackground,
    showCharacter,
    setCharacterExpression,
    hideCharacter,
    clearCharacters,
    triggerFx,
    setOverlay,
    setFilter,
    setCamera,
    advanceAfterLine,
    advanceAfterWait,
    advanceAfterTitleCard,
    advanceAfterCutscene,
    selectChoice,
    restartStory,
    startStoryAtScene,
    restoreState,
    jumpToScene
  } = useStoryEngine(STORY_DATA);

  const [screen, setScreen] = useState<ScreenMode>("title");
  const [screenCurtainOpaque, setScreenCurtainOpaque] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [modalOrigin, setModalOrigin] = useState<ModalOrigin>("title");
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [isMuted, setIsMuted] = useState(false);
  const [savesMap, setSavesMap] = useState<SaveSlotsMap>(() => loadAllSaves());
  const [readLines, setReadLines] = useState<Set<string>>(() => loadReadLines());
  const [unlockedCgs, setUnlockedCgs] = useState<Set<string>>(() => loadUnlockedCgs());
  const [unlockedProfiles, setUnlockedProfiles] = useState<Set<string>>(() =>
    loadUnlockedProfiles()
  );
  const [storyCompletedOnce, setStoryCompletedOnce] = useState<boolean>(() =>
    loadStoryCompletedOnce()
  );

  const [autoMode, setAutoMode] = useState(false);
  const [skipMode, setSkipMode] = useState(false);
  const [uiHidden, setUiHidden] = useState(false);
  const [systemToast, setSystemToast] = useState<string | null>(null);
  const [choiceNoticeBanner, setChoiceNoticeBanner] = useState<string | null>(null);
  const [activeFx, setActiveFx] = useState<FxTriggerEvent | null>(null);
  const [musicRoomPreviewTrack, setMusicRoomPreviewTrack] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const dialogueRef = useRef<DialogueBoxHandle | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioManagerRef = useRef<AudioManager | null>(null);

  const lastAffectionAudioIdRef = useRef<number>(
    affectionEvents.length > 0 ? affectionEvents[affectionEvents.length - 1].id : 0
  );
  const lastSfxEventIdRef = useRef<number>(
    sfxEvents.length > 0 ? sfxEvents[sfxEvents.length - 1].id : 0
  );
  const lastFxEventIdRef = useRef<number>(
    fxEvents.length > 0 ? fxEvents[fxEvents.length - 1].id : 0
  );
  const lastNoticeEventIdRef = useRef<number>(
    noticeEvents.length > 0 ? noticeEvents[noticeEvents.length - 1].id : 0
  );

  // Inicializa o gerenciador de áudio uma única vez
  useEffect(() => {
    const manager = new AudioManager(AUDIO_DATA);
    audioManagerRef.current = manager;
    return () => {
      manager.dispose();
      audioManagerRef.current = null;
    };
  }, []);

  // Sincroniza volumes e mute com o AudioManager e salva settings no localStorage
  useEffect(() => {
    saveSettings(settings);
    audioManagerRef.current?.setSettings(
      settings.bgmVolume,
      settings.sfxVolume,
      isMuted,
      settings.voiceVolume
    );
  }, [settings, isMuted]);

  // Limpa prévia da Sala de Música ao fechá-la
  useEffect(() => {
    if (activeModal !== "music" && musicRoomPreviewTrack !== null) {
      setMusicRoomPreviewTrack(null);
    }
  }, [activeModal, musicRoomPreviewTrack]);

  // Troca de BGM com loop e crossfade conforme Sala de Música / tela / cenário / override
  useEffect(() => {
    if (activeModal === "music" && musicRoomPreviewTrack) {
      audioManagerRef.current?.playBgm(musicRoomPreviewTrack, 400);
      return;
    }

    const targetTrack = resolveActiveBgmTrack({
      screen,
      background,
      bgmOverride,
      catalog: AUDIO_DATA
    });
    audioManagerRef.current?.playBgm(targetTrack, 650);
  }, [activeModal, musicRoomPreviewTrack, screen, background, bgmOverride]);

  // Reproduz SFX quando o jogador ganha/perde afeição
  useEffect(() => {
    if (affectionEvents.length === 0) {
      lastAffectionAudioIdRef.current = 0;
      return;
    }
    const fresh = affectionEvents.filter((ev) => ev.id > lastAffectionAudioIdRef.current);
    if (fresh.length === 0) return;
    lastAffectionAudioIdRef.current = fresh[fresh.length - 1].id;

    const hasPositive = fresh.some((ev) => ev.delta > 0);
    audioManagerRef.current?.playSfx(hasPositive ? "affectionUp" : "affectionDown");
  }, [affectionEvents]);

  // Reproduz SFX disparados diretamente por comandos `{ "type": "sfx" }` no JSON
  useEffect(() => {
    if (sfxEvents.length === 0) {
      lastSfxEventIdRef.current = 0;
      return;
    }
    const fresh = sfxEvents.filter((ev) => ev.id > lastSfxEventIdRef.current);
    if (fresh.length === 0) return;
    lastSfxEventIdRef.current = fresh[fresh.length - 1].id;

    for (const ev of fresh) {
      audioManagerRef.current?.playSfx(ev.sfxId);
    }
  }, [sfxEvents]);

  // Reproduz efeitos visuais instantâneos (`{ "type": "fx" }`) durante a partida
  useEffect(() => {
    if (fxEvents.length === 0) {
      lastFxEventIdRef.current = 0;
      return;
    }
    const fresh = fxEvents.filter((ev) => ev.id > lastFxEventIdRef.current);
    if (fresh.length === 0) return;
    const latest = fresh[fresh.length - 1];
    lastFxEventIdRef.current = latest.id;

    if (screen !== "playing") return;

    setActiveFx(latest);
    if (fxTimerRef.current) clearTimeout(fxTimerRef.current);
    fxTimerRef.current = setTimeout(() => {
      setActiveFx((curr) => (curr?.id === latest.id ? null : curr));
    }, latest.duration + 40);
  }, [fxEvents, screen]);

  // Exibe notificação de escolha marcante ("Jared Scott vai se lembrar disso.")
  useEffect(() => {
    if (noticeEvents.length === 0) {
      lastNoticeEventIdRef.current = 0;
      return;
    }
    const fresh = noticeEvents.filter((ev) => ev.id > lastNoticeEventIdRef.current);
    if (fresh.length === 0) return;
    const latest = fresh[fresh.length - 1];
    lastNoticeEventIdRef.current = latest.id;

    if (screen !== "playing") return;

    setChoiceNoticeBanner(latest.text);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => {
      setChoiceNoticeBanner(null);
    }, 3400);
  }, [noticeEvents, screen]);

  // Desbloqueia CG permanentemente quando exibida em cena
  useEffect(() => {
    if (screen === "playing" && activeCg?.id && !activeCg.id.startsWith("/")) {
      setUnlockedCgs(unlockCgIds(activeCg.id));
    }
  }, [screen, activeCg]);

  // Desbloqueia Perfis dos Personagens conforme eles aparecem em cena
  useEffect(() => {
    if (screen !== "playing") return;
    const activeCharIds = [
      characters.left?.id,
      characters.center?.id,
      characters.right?.id
    ].filter((id): id is string => Boolean(id));

    if (activeCharIds.length > 0) {
      setUnlockedProfiles(unlockProfileIds(activeCharIds));
    }
  }, [screen, characters]);

  // Ao alcançar o fim do Capítulo 2 (waitingType === null), libera Seleção de Capítulo e todos os perfis
  useEffect(() => {
    if (screen === "playing" && waitingType === null) {
      setAutoMode(false);
      setSkipMode(false);
      setStoryCompletedOnce(markStoryCompletedOnce());
      setUnlockedProfiles(unlockProfileIds(["css", "html", "js"]));
    }
  }, [screen, waitingType]);

  // Processa pausas dramáticas (`{ "type": "wait", "ms": ... }`)
  useEffect(() => {
    if (screen !== "playing" || activeModal !== null || waitingType !== "wait" || !activeWait) {
      return undefined;
    }
    const delayMs = skipMode ? 50 : activeWait.ms;
    const timer = setTimeout(() => {
      advanceAfterWait();
    }, delayMs);
    return () => clearTimeout(timer);
  }, [screen, activeModal, waitingType, activeWait, skipMode, advanceAfterWait]);

  const playUiClick = useCallback(() => {
    audioManagerRef.current?.playSfx("click");
  }, []);

  const handleVoiceBlip = useCallback((charKey: string) => {
    audioManagerRef.current?.playVoiceBlip(charKey);
  }, []);

  const handleCutscenePlayBgm = useCallback((trackId: string) => {
    audioManagerRef.current?.playBgm(trackId, 600);
  }, []);

  const handleCutscenePlaySfx = useCallback((sfxId: string) => {
    audioManagerRef.current?.playSfx(sfxId);
  }, []);

  const handleUnlockCg = useCallback((ids: string | string[]) => {
    setUnlockedCgs(unlockCgIds(ids));
  }, []);

  const showNotice = useCallback((msg: string) => {
    setSystemToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setSystemToast(null);
    }, 2200);
  }, []);

  const runWithScreenFade = useCallback((action: () => void) => {
    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    setScreenCurtainOpaque(true);
    transitionTimerRef.current = setTimeout(() => {
      action();
      setScreenCurtainOpaque(false);
    }, 260);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
      if (fxTimerRef.current) clearTimeout(fxTimerRef.current);
    };
  }, []);

  // Sincroniza estado do botão Tela Cheia caso o usuário saia via tecla ESC do navegador
  useEffect(() => {
    const onFullscreenChange = () => {
      const isFull = Boolean(document.fullscreenElement);
      setSettings((prev) => (prev.fullscreen === isFull ? prev : { ...prev, fullscreen: isFull }));
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // Grava Autosave (slot 0) durante a partida (enquanto houver interação ativa)
  useEffect(() => {
    if (screen !== "playing" || waitingType === null) return;
    const updated = saveToSlot(AUTOSAVE_SLOT_ID, engineState);
    setSavesMap(updated);
  }, [screen, waitingType, engineState]);

  // Ao surgir um menu de escolha, interrompe o modo Pular e reexibe a UI
  useEffect(() => {
    if (choiceMenu) {
      if (skipMode) setSkipMode(false);
      if (uiHidden) setUiHidden(false);
    }
  }, [choiceMenu, skipMode, uiHidden]);

  // Se Reduzir Movimento for ativado, zera deslocamento de parallax imediatamente
  useEffect(() => {
    if (settings.reduceMotion && containerRef.current) {
      containerRef.current.style.setProperty("--parallax-x", "0");
      containerRef.current.style.setProperty("--parallax-y", "0");
    }
  }, [settings.reduceMotion]);

  const handlePointerMoveParallax = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (settings.reduceMotion || screen !== "playing" || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      containerRef.current.style.setProperty("--parallax-x", nx.toFixed(3));
      containerRef.current.style.setProperty("--parallax-y", ny.toFixed(3));
    },
    [settings.reduceMotion, screen]
  );

  const handlePointerLeaveParallax = useCallback(() => {
    if (!containerRef.current) return;
    containerRef.current.style.setProperty("--parallax-x", "0");
    containerRef.current.style.setProperty("--parallax-y", "0");
  }, []);

  const markLineAsRead = useCallback((lineKey?: string) => {
    if (!lineKey) return;
    setReadLines((prev) => {
      if (prev.has(lineKey)) return prev;
      const next = new Set(prev);
      next.add(lineKey);
      saveReadLines(next);
      return next;
    });
  }, []);

  const handleAdvanceDialogue = useCallback(() => {
    if (dialogueLine?.lineKey) {
      markLineAsRead(dialogueLine.lineKey);
    }
    advanceAfterLine();
  }, [dialogueLine?.lineKey, markLineAsRead, advanceAfterLine]);

  const handleSelectChoiceWithAudio = useCallback(
    (opt: ActiveChoiceOption) => {
      audioManagerRef.current?.playSfx("choice");
      selectChoice(opt);
    },
    [selectChoice]
  );

  const handleToggleAuto = useCallback(() => {
    playUiClick();
    setAutoMode((prev) => {
      const next = !prev;
      if (next) setSkipMode(false);
      return next;
    });
  }, [playUiClick]);

  const handleToggleSkip = useCallback(() => {
    playUiClick();
    if (!skipMode && waitingType === "say" && dialogueLine && !readLines.has(dialogueLine.lineKey)) {
      showNotice("Apenas falas já lidas podem ser puladas.");
      return;
    }
    setSkipMode((prev) => {
      const next = !prev;
      if (next) setAutoMode(false);
      return next;
    });
  }, [playUiClick, skipMode, waitingType, dialogueLine, readLines, showNotice]);

  const handleStopSkipUnread = useCallback(() => {
    setSkipMode(false);
    showNotice("Pulo interrompido: texto inédito.");
  }, [showNotice]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => normalizeSettings({ ...prev, ...patch }));
    if (patch.sfxVolume !== undefined) {
      audioManagerRef.current?.playSfx("click");
    }
    if (patch.voiceVolume !== undefined) {
      audioManagerRef.current?.playVoiceBlip("css");
    }
  }, []);

  const handleResetSettings = useCallback(() => {
    playUiClick();
    setSettings((prev) => ({
      ...DEFAULT_SETTINGS,
      fullscreen: prev.fullscreen
    }));
  }, [playUiClick]);

  const handleToggleFullscreen = useCallback(async () => {
    playUiClick();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setSettings((prev) => ({ ...prev, fullscreen: true }));
      } else {
        await document.exitFullscreen();
        setSettings((prev) => ({ ...prev, fullscreen: false }));
      }
    } catch (err) {
      console.warn("Não foi possível alternar tela cheia:", err);
    }
  }, [playUiClick]);

  const handleNewGame = useCallback(() => {
    playUiClick();
    setAutoMode(false);
    setSkipMode(false);
    setActiveModal(null);
    runWithScreenFade(() => {
      restartStory();
      setScreen("playing");
    });
  }, [playUiClick, restartStory, runWithScreenFade]);

  const handleStartChapterScene = useCallback(
    (sceneId: string) => {
      playUiClick();
      setAutoMode(false);
      setSkipMode(false);
      setActiveModal(null);
      runWithScreenFade(() => {
        startStoryAtScene(sceneId);
        setScreen("playing");
      });
    },
    [playUiClick, startStoryAtScene, runWithScreenFade]
  );

  const handleContinueLatest = useCallback(() => {
    const latest = getMostRecentSave(savesMap);
    if (!latest) return;
    playUiClick();
    setAutoMode(false);
    setSkipMode(false);
    setActiveModal(null);
    runWithScreenFade(() => {
      restoreState(latest.engineState);
      setScreen("playing");
      const label =
        latest.slotId === AUTOSAVE_SLOT_ID
          ? "Autosave carregado."
          : latest.slotId === QUICKSAVE_SLOT_ID
            ? "Quick Save carregado."
            : `Slot ${latest.slotId} carregado.`;
      showNotice(label);
    });
  }, [savesMap, playUiClick, restoreState, showNotice, runWithScreenFade]);

  const handleSaveToSlot = useCallback(
    (slotId: number) => {
      playUiClick();
      const updated = saveToSlot(slotId, engineState);
      setSavesMap(updated);
      showNotice(
        slotId === QUICKSAVE_SLOT_ID
          ? "⚡ Quick Save concluído (F5)!"
          : `Progresso salvo no Slot ${slotId}!`
      );
    },
    [playUiClick, engineState, showNotice]
  );

  const handleLoadFromSlot = useCallback(
    (slotId: number) => {
      const record = savesMap[String(slotId)];
      if (!record) return;
      playUiClick();
      setAutoMode(false);
      setSkipMode(false);
      setActiveModal(null);
      runWithScreenFade(() => {
        restoreState(record.engineState);
        setScreen("playing");
        const label =
          slotId === AUTOSAVE_SLOT_ID
            ? "Autosave carregado!"
            : slotId === QUICKSAVE_SLOT_ID
              ? "⚡ Quick Load carregado (F9)!"
              : `Slot ${slotId} carregado!`;
        showNotice(label);
      });
    },
    [savesMap, playUiClick, restoreState, showNotice, runWithScreenFade]
  );

  const handleQuickSave = useCallback(() => {
    if (screen !== "playing" || waitingType === null) return;
    handleSaveToSlot(QUICKSAVE_SLOT_ID);
  }, [screen, waitingType, handleSaveToSlot]);

  const handleQuickLoad = useCallback(() => {
    const record = savesMap[String(QUICKSAVE_SLOT_ID)];
    if (!record) {
      showNotice("Nenhum Quick Save (F5) gravado ainda.");
      return;
    }
    handleLoadFromSlot(QUICKSAVE_SLOT_ID);
  }, [savesMap, handleLoadFromSlot, showNotice]);

  const handleDeleteSlot = useCallback(
    (slotId: number) => {
      playUiClick();
      const updated = deleteSaveSlot(slotId);
      setSavesMap(updated);
      showNotice(`Slot ${slotId} removido.`);
    },
    [playUiClick, showNotice]
  );

  const closeSubModal = useCallback(() => {
    playUiClick();
    setActiveModal(modalOrigin === "pause" ? "pause" : null);
  }, [playUiClick, modalOrigin]);

  const openModalFrom = useCallback(
    (modal: ActiveModal, origin: ModalOrigin) => {
      playUiClick();
      setModalOrigin(origin);
      setActiveModal(modal);
    },
    [playUiClick]
  );

  const handleStageAdvance = useCallback(() => {
    if (screen !== "playing" || activeModal !== null || choiceMenu || waitingType === null) {
      return;
    }
    if (uiHidden) {
      setUiHidden(false);
      return;
    }
    if (waitingType === "cutscene" || waitingType === "titleCard") return;
    if (waitingType === "wait") {
      advanceAfterWait();
      return;
    }
    if (skipMode) {
      setSkipMode(false);
      return;
    }
    playUiClick();
    dialogueRef.current?.triggerAdvanceOrComplete();
  }, [
    screen,
    activeModal,
    choiceMenu,
    waitingType,
    uiHidden,
    skipMode,
    playUiClick,
    advanceAfterWait
  ]);

  // Atalhos globais de teclado (incluindo F5 Quick Save e F9 Quick Load)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;

      if (event.code === "F5" && screen === "playing" && waitingType !== null) {
        event.preventDefault();
        handleQuickSave();
        return;
      }

      if (event.code === "F9") {
        event.preventDefault();
        handleQuickLoad();
        return;
      }

      if (event.code === "Escape") {
        event.preventDefault();
        if (uiHidden) {
          setUiHidden(false);
          return;
        }
        if (activeModal !== null) {
          if (activeModal === "pause" || activeModal === "credits") {
            playUiClick();
            setActiveModal(null);
          } else {
            closeSubModal();
          }
        } else if (skipMode || autoMode) {
          setSkipMode(false);
          setAutoMode(false);
        } else if (screen === "playing" && waitingType !== null) {
          playUiClick();
          setActiveModal("pause");
        }
        return;
      }

      const active = document.activeElement;
      const isControlFocused =
        active &&
        (active.tagName === "INPUT" ||
          active.tagName === "TEXTAREA" ||
          active.tagName === "SELECT" ||
          active.tagName === "BUTTON");

      if (!isControlFocused && event.code === "KeyM") {
        event.preventDefault();
        setIsMuted((prev) => !prev);
        return;
      }

      if (screen !== "playing" || activeModal !== null || waitingType === null) return;
      if (waitingType === "cutscene") return;

      if (!choiceMenu && !isControlFocused) {
        if (event.code === "KeyH") {
          event.preventDefault();
          setUiHidden((prev) => !prev);
          return;
        }
        if (event.code === "KeyL" || event.code === "KeyB") {
          event.preventDefault();
          setUiHidden(false);
          openModalFrom("backlog", "playing");
          return;
        }
        if (event.code === "KeyA") {
          event.preventDefault();
          setUiHidden(false);
          handleToggleAuto();
          return;
        }
        if (event.code === "KeyS") {
          event.preventDefault();
          setUiHidden(false);
          handleToggleSkip();
          return;
        }
      }

      if (choiceMenu || isControlFocused) return;
      if (event.code !== "Space" && event.code !== "Enter") return;

      event.preventDefault();
      if (uiHidden) {
        setUiHidden(false);
        return;
      }
      if (waitingType === "titleCard") {
        advanceAfterTitleCard();
        return;
      }
      if (waitingType === "wait") {
        advanceAfterWait();
        return;
      }
      if (skipMode) {
        setSkipMode(false);
        return;
      }
      playUiClick();
      dialogueRef.current?.triggerAdvanceOrComplete();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    screen,
    activeModal,
    choiceMenu,
    waitingType,
    uiHidden,
    skipMode,
    autoMode,
    playUiClick,
    closeSubModal,
    openModalFrom,
    handleToggleAuto,
    handleToggleSkip,
    handleQuickSave,
    handleQuickLoad,
    advanceAfterTitleCard,
    advanceAfterWait
  ]);

  const typingSpeedMs = textSpeedToMs(settings.textSpeed);
  const hasSavedGame = Object.keys(savesMap).length > 0;
  const hasQuickSave = Boolean(savesMap[String(QUICKSAVE_SLOT_ID)]);
  const totalCgCount = Object.keys(CUTSCENES_DATA.cgs).length;
  const isCurrentLineRead = Boolean(dialogueLine && readLines.has(dialogueLine.lineKey));
  const isDialogueBlocked = Boolean(
    uiHidden ||
      choiceMenu ||
      activeModal !== null ||
      screen !== "playing" ||
      waitingType === null ||
      waitingType === "cutscene" ||
      waitingType === "titleCard" ||
      waitingType === "wait"
  );

  const originX = camera.focus === "left" ? "24%" : camera.focus === "right" ? "76%" : "50%";
  const cameraRigStyle = {
    "--cam-zoom": camera.zoom,
    "--cam-pan-x": `${camera.panX}%`,
    "--cam-pan-y": `${camera.panY}%`,
    "--cam-origin-x": originX,
    "--cam-duration": `${camera.duration}ms`,
    "--filter-duration": `${activeFilter.duration}ms`
  } as CSSProperties;

  const resolvedShakeIntensity =
    settings.reduceMotion || settings.shakeIntensity === "off"
      ? null
      : settings.shakeIntensity === "subtle"
        ? "soft"
        : activeFx?.intensity;

  const stageShakeClass =
    activeFx?.effect === "shake" && resolvedShakeIntensity
      ? `is-shaking-${resolvedShakeIntensity}`
      : "";

  const containerStyle = {
    "--vn-font-scale": fontSizeToScale(settings.fontSize),
    "--vn-box-opacity": (settings.dialogueOpacity / 100).toFixed(2)
  } as CSSProperties;

  const currentAffection = {
    html: Number(readNestedVar(vars, "affection.html")) || 0,
    js: Number(readNestedVar(vars, "affection.js")) || 0
  };

  return (
    <div id="app">
      <div
        id="game-container"
        ref={containerRef}
        aria-label="Janela do jogo Lover Code"
        data-reduce-motion={settings.reduceMotion ? "true" : "false"}
        data-disable-flashes={settings.disableFlashes ? "true" : "false"}
        data-shake-mode={settings.shakeIntensity}
        style={containerStyle}
        onClick={handleStageAdvance}
        onPointerMove={handlePointerMoveParallax}
        onPointerLeave={handlePointerLeaveParallax}
      >
        {screen === "title" ? (
          <TitleScreen
            hasSavedGame={hasSavedGame}
            isStoryCompletedOnce={storyCompletedOnce}
            unlockedCgCount={unlockedCgs.size}
            totalCgCount={totalCgCount}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            onNewGame={handleNewGame}
            onContinue={handleContinueLatest}
            onOpenLoad={() => openModalFrom("load", "title")}
            onOpenChapterSelect={() => openModalFrom("chapters", "title")}
            onOpenGallery={() => openModalFrom("gallery", "title")}
            onOpenMusicRoom={() => openModalFrom("music", "title")}
            onOpenProfiles={() => openModalFrom("profiles", "title")}
            onOpenSettings={() => openModalFrom("settings", "title")}
            onOpenCredits={() => {
              playUiClick();
              setActiveModal("credits");
            }}
          />
        ) : (
          <>
            <div
              className={`stage-camera-rig ${stageShakeClass}`.trim()}
              data-filter={activeFilter.preset}
              style={cameraRigStyle}
            >
              <BackgroundLayer background={background} />

              <EffectsLayer
                position="back"
                activeOverlays={activeOverlays}
                disableFlashes={settings.disableFlashes}
              />

              <CharacterLayer
                characters={characters}
                lastExitAnims={lastExitAnims}
                activeSpeakerId={dialogueLine?.charKey || ""}
                reduceMotion={settings.reduceMotion}
              />

              <CgLayer activeCg={activeCg} />
            </div>

            <EffectsLayer
              position="front"
              activeOverlays={activeOverlays}
              activeFx={activeFx}
              disableFlashes={settings.disableFlashes}
            />

            {waitingType !== null &&
              waitingType !== "cutscene" &&
              waitingType !== "titleCard" &&
              !uiHidden && (
                <DialogueBox
                  ref={dialogueRef}
                  line={dialogueLine}
                  typingSpeedMs={typingSpeedMs}
                  autoMode={autoMode}
                  skipMode={skipMode}
                  isCurrentLineRead={isCurrentLineRead}
                  isPausedOrBlocked={isDialogueBlocked}
                  onVoiceBlip={handleVoiceBlip}
                  onAdvance={handleAdvanceDialogue}
                  onToggleAuto={handleToggleAuto}
                  onToggleSkip={handleToggleSkip}
                  onStopSkipUnread={handleStopSkipUnread}
                  onOpenBacklog={() => openModalFrom("backlog", "playing")}
                  onOpenSave={() => openModalFrom("save", "playing")}
                  onOpenLoad={() => openModalFrom("load", "playing")}
                  onQuickSave={handleQuickSave}
                  onQuickLoad={handleQuickLoad}
                  onHideUi={() => setUiHidden(true)}
                  hasQuickSave={hasQuickSave}
                />
              )}

            <ChoiceOverlay
              choiceMenu={choiceMenu}
              isBlocked={activeModal !== null}
              onSelectChoice={handleSelectChoiceWithAudio}
              onHoverChoice={() => audioManagerRef.current?.playSfx("hover")}
            />

            <AffectionFeedback events={affectionEvents} characters={characters} />

            {choiceNoticeBanner && !uiHidden && (
              <div className="choice-memory-banner" role="status" aria-live="polite">
                <span className="choice-memory-icon">✦</span>
                <span>{choiceNoticeBanner}</span>
              </div>
            )}

            {uiHidden && (
              <div className="ui-hidden-hint" aria-live="polite">
                Interface oculta — clique ou pressione H para exibir
              </div>
            )}

            {waitingType === "titleCard" && (
              <TitleCardOverlay
                titleCard={activeTitleCard}
                skipMode={skipMode}
                isPaused={activeModal !== null}
                onComplete={advanceAfterTitleCard}
              />
            )}

            {waitingType === "cutscene" && (
              <CutscenePlayer
                cutsceneId={activeCutsceneId}
                skipMode={skipMode}
                isPaused={activeModal !== null}
                disableFlashes={settings.disableFlashes}
                reduceMotion={settings.reduceMotion}
                shakeIntensity={settings.shakeIntensity}
                onPlayBgm={handleCutscenePlayBgm}
                onPlaySfx={handleCutscenePlaySfx}
                onUnlockCg={handleUnlockCg}
                onComplete={advanceAfterCutscene}
              />
            )}

            {waitingType === null && (
              <ChapterEndScreen
                vars={vars}
                unlockedCgCount={unlockedCgs.size}
                totalCgCount={totalCgCount}
                onOpenGallery={() => openModalFrom("gallery", "playing")}
                onOpenMusicRoom={() => openModalFrom("music", "playing")}
                onOpenProfiles={() => openModalFrom("profiles", "playing")}
                onOpenChapterSelect={() => openModalFrom("chapters", "playing")}
                onReturnToTitle={() => {
                  playUiClick();
                  runWithScreenFade(() => setScreen("title"));
                }}
              />
            )}

            {waitingType !== null && !uiHidden && (
              <HudLayer
                currentScene={currentScene}
                vars={vars}
                characters={characters}
                activeOverlays={activeOverlays}
                activeFilter={activeFilter}
                camera={camera}
                isMuted={isMuted}
                onToggleMute={handleToggleMute}
                onOpenPause={() => {
                  playUiClick();
                  setActiveModal("pause");
                }}
                onRestart={() => {
                  playUiClick();
                  setAutoMode(false);
                  setSkipMode(false);
                  runWithScreenFade(() => restartStory());
                }}
                onJumpToScene={jumpToScene}
                onSetBackground={setBackground}
                onShowCharacter={showCharacter}
                onHideCharacter={hideCharacter}
                onSetExpression={setCharacterExpression}
                onClearCharacters={clearCharacters}
                onTriggerFx={(fx) => triggerFx(fx)}
                onSetOverlay={setOverlay}
                onSetFilter={(preset) => setFilter(preset)}
                onSetCamera={setCamera}
              />
            )}
          </>
        )}

        {/* Cortina global de transição entre Tela de Título e Jogo */}
        <div
          className={`screen-transition-curtain ${screenCurtainOpaque ? "is-opaque" : ""}`}
          aria-hidden="true"
        />

        {systemToast && (
          <div className="system-toast" role="status" aria-live="polite">
            {systemToast}
          </div>
        )}

        {activeModal === "pause" && (
          <PauseModal
            onResume={() => {
              playUiClick();
              setActiveModal(null);
            }}
            onOpenSave={() => openModalFrom("save", "pause")}
            onOpenLoad={() => openModalFrom("load", "pause")}
            onOpenBacklog={() => openModalFrom("backlog", "pause")}
            onOpenGallery={() => openModalFrom("gallery", "pause")}
            onOpenSettings={() => openModalFrom("settings", "pause")}
            onRestartStory={() => {
              playUiClick();
              setAutoMode(false);
              setSkipMode(false);
              setActiveModal(null);
              runWithScreenFade(() => restartStory());
            }}
            onReturnToTitle={() => {
              playUiClick();
              setAutoMode(false);
              setSkipMode(false);
              setActiveModal(null);
              runWithScreenFade(() => setScreen("title"));
            }}
          />
        )}

        {(activeModal === "save" || activeModal === "load") && (
          <SaveLoadModal
            mode={activeModal}
            savesMap={savesMap}
            canSaveNow={screen === "playing" && waitingType !== null}
            onSwitchMode={(nextMode) => {
              playUiClick();
              setActiveModal(nextMode);
            }}
            onSaveSlot={handleSaveToSlot}
            onLoadSlot={handleLoadFromSlot}
            onDeleteSlot={handleDeleteSlot}
            onClose={closeSubModal}
          />
        )}

        {activeModal === "backlog" && (
          <BacklogModal history={history} onClose={closeSubModal} />
        )}

        {activeModal === "gallery" && (
          <GalleryModal unlockedCgs={unlockedCgs} onClose={closeSubModal} />
        )}

        {activeModal === "music" && (
          <MusicRoomModal
            playingTrackId={musicRoomPreviewTrack}
            onSelectTrack={(trackId) => setMusicRoomPreviewTrack(trackId)}
            onClose={closeSubModal}
          />
        )}

        {activeModal === "profiles" && (
          <CharacterProfilesModal
            unlockedProfiles={unlockedProfiles}
            currentAffection={currentAffection}
            onClose={closeSubModal}
          />
        )}

        {activeModal === "chapters" && (
          <ChapterSelectModal
            isUnlocked={storyCompletedOnce}
            onSelectChapterScene={handleStartChapterScene}
            onClose={closeSubModal}
          />
        )}

        {activeModal === "settings" && (
          <SettingsModal
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onToggleFullscreen={handleToggleFullscreen}
            onResetDefaults={handleResetSettings}
            onClose={closeSubModal}
          />
        )}

        {activeModal === "credits" && (
          <CreditsModal
            onClose={() => {
              playUiClick();
              setActiveModal(null);
            }}
          />
        )}
      </div>
    </div>
  );
}
