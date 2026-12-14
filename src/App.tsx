import { useCallback, useEffect, useRef, useState } from "react";
import AffectionFeedback from "@/components/AffectionFeedback";
import BackgroundLayer from "@/components/BackgroundLayer";
import BacklogModal from "@/components/BacklogModal";
import CharacterLayer from "@/components/CharacterLayer";
import ChoiceOverlay from "@/components/ChoiceOverlay";
import CreditsModal from "@/components/CreditsModal";
import DialogueBox, { type DialogueBoxHandle } from "@/components/DialogueBox";
import HudLayer from "@/components/HudLayer";
import PauseModal from "@/components/PauseModal";
import SaveLoadModal from "@/components/SaveLoadModal";
import SettingsModal from "@/components/SettingsModal";
import TitleScreen from "@/components/TitleScreen";
import { AUDIO_DATA, STORY_DATA } from "@/data";
import { AudioManager, resolveActiveBgmTrack } from "@/engine/audioManager";
import type { ActiveChoiceOption } from "@/engine/interpreter";
import {
  AUTOSAVE_SLOT_ID,
  deleteSaveSlot,
  getMostRecentSave,
  loadAllSaves,
  loadReadLines,
  saveReadLines,
  saveToSlot,
  type SaveSlotsMap
} from "@/engine/saveSystem";
import {
  DEFAULT_SETTINGS,
  loadSettings,
  normalizeSettings,
  saveSettings,
  textSpeedToMs,
  type GameSettings
} from "@/engine/settings";
import { useStoryEngine } from "@/engine/useStoryEngine";

type ScreenMode = "title" | "playing";
type ActiveModal = "pause" | "settings" | "credits" | "save" | "load" | "backlog" | null;
type ModalOrigin = "title" | "playing" | "pause";

export default function App() {
  const {
    engineState,
    currentScene,
    background,
    bgmOverride,
    characters,
    lastExitAnims,
    dialogueLine,
    choiceMenu,
    affectionEvents,
    sfxEvents,
    history,
    vars,
    setBackground,
    showCharacter,
    setCharacterExpression,
    hideCharacter,
    clearCharacters,
    advanceAfterLine,
    selectChoice,
    restartStory,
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

  const [autoMode, setAutoMode] = useState(false);
  const [skipMode, setSkipMode] = useState(false);
  const [systemToast, setSystemToast] = useState<string | null>(null);

  const dialogueRef = useRef<DialogueBoxHandle | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioManagerRef = useRef<AudioManager | null>(null);

  const lastAffectionAudioIdRef = useRef<number>(
    affectionEvents.length > 0 ? affectionEvents[affectionEvents.length - 1].id : 0
  );
  const lastSfxEventIdRef = useRef<number>(
    sfxEvents.length > 0 ? sfxEvents[sfxEvents.length - 1].id : 0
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
    audioManagerRef.current?.setSettings(settings.bgmVolume, settings.sfxVolume, isMuted);
  }, [settings, isMuted]);

  // Troca de BGM com loop e crossfade conforme tela/cenário/override
  useEffect(() => {
    const targetTrack = resolveActiveBgmTrack({
      screen,
      background,
      bgmOverride,
      catalog: AUDIO_DATA
    });
    audioManagerRef.current?.playBgm(targetTrack, 650);
  }, [screen, background, bgmOverride]);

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

  const playUiClick = useCallback(() => {
    audioManagerRef.current?.playSfx("click");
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
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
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

  // Grava Autosave (slot 0) durante a partida
  useEffect(() => {
    if (screen !== "playing") return;
    const updated = saveToSlot(AUTOSAVE_SLOT_ID, engineState);
    setSavesMap(updated);
  }, [screen, engineState]);

  // Ao surgir um menu de escolha, interrompe o modo Pular automaticamente
  useEffect(() => {
    if (choiceMenu && skipMode) {
      setSkipMode(false);
    }
  }, [choiceMenu, skipMode]);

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
    if (!skipMode && dialogueLine && !readLines.has(dialogueLine.lineKey)) {
      showNotice("Apenas falas já lidas podem ser puladas.");
      return;
    }
    setSkipMode((prev) => {
      const next = !prev;
      if (next) setAutoMode(false);
      return next;
    });
  }, [playUiClick, skipMode, dialogueLine, readLines, showNotice]);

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
      showNotice(
        latest.slotId === AUTOSAVE_SLOT_ID
          ? "Autosave carregado."
          : `Slot ${latest.slotId} carregado.`
      );
    });
  }, [savesMap, playUiClick, restoreState, showNotice, runWithScreenFade]);

  const handleSaveToSlot = useCallback(
    (slotId: number) => {
      playUiClick();
      const updated = saveToSlot(slotId, engineState);
      setSavesMap(updated);
      showNotice(`Progresso salvo no Slot ${slotId}!`);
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
        showNotice(
          slotId === AUTOSAVE_SLOT_ID ? "Autosave carregado!" : `Slot ${slotId} carregado!`
        );
      });
    },
    [savesMap, playUiClick, restoreState, showNotice, runWithScreenFade]
  );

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
    if (screen !== "playing" || activeModal !== null || choiceMenu) return;
    if (skipMode) {
      setSkipMode(false);
      return;
    }
    playUiClick();
    dialogueRef.current?.triggerAdvanceOrComplete();
  }, [screen, activeModal, choiceMenu, skipMode, playUiClick]);

  // Atalhos globais de teclado
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;

      if (event.code === "Escape") {
        event.preventDefault();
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
        } else if (screen === "playing") {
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

      if (screen !== "playing" || activeModal !== null) return;

      if (!choiceMenu && !isControlFocused) {
        if (event.code === "KeyH") {
          event.preventDefault();
          openModalFrom("backlog", "playing");
          return;
        }
        if (event.code === "KeyA") {
          event.preventDefault();
          handleToggleAuto();
          return;
        }
        if (event.code === "KeyS") {
          event.preventDefault();
          handleToggleSkip();
          return;
        }
      }

      if (choiceMenu || isControlFocused) return;
      if (event.code !== "Space" && event.code !== "Enter") return;

      event.preventDefault();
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
    skipMode,
    autoMode,
    playUiClick,
    closeSubModal,
    openModalFrom,
    handleToggleAuto,
    handleToggleSkip
  ]);

  const typingSpeedMs = textSpeedToMs(settings.textSpeed);
  const hasSavedGame = Object.keys(savesMap).length > 0;
  const isCurrentLineRead = Boolean(dialogueLine && readLines.has(dialogueLine.lineKey));
  const isDialogueBlocked = Boolean(choiceMenu || activeModal !== null || screen !== "playing");

  return (
    <div id="app">
      <div
        id="game-container"
        aria-label="Janela do jogo Lover Code"
        onClick={handleStageAdvance}
      >
        {screen === "title" ? (
          <TitleScreen
            hasSavedGame={hasSavedGame}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            onNewGame={handleNewGame}
            onContinue={handleContinueLatest}
            onOpenLoad={() => openModalFrom("load", "title")}
            onOpenSettings={() => openModalFrom("settings", "title")}
            onOpenCredits={() => {
              playUiClick();
              setActiveModal("credits");
            }}
          />
        ) : (
          <>
            <BackgroundLayer background={background} />

            <CharacterLayer
              characters={characters}
              lastExitAnims={lastExitAnims}
              activeSpeakerId={dialogueLine?.charKey || ""}
            />

            <DialogueBox
              ref={dialogueRef}
              line={dialogueLine}
              typingSpeedMs={typingSpeedMs}
              autoMode={autoMode}
              skipMode={skipMode}
              isCurrentLineRead={isCurrentLineRead}
              isPausedOrBlocked={isDialogueBlocked}
              onAdvance={handleAdvanceDialogue}
              onToggleAuto={handleToggleAuto}
              onToggleSkip={handleToggleSkip}
              onStopSkipUnread={handleStopSkipUnread}
              onOpenBacklog={() => openModalFrom("backlog", "playing")}
              onOpenSave={() => openModalFrom("save", "playing")}
              onOpenLoad={() => openModalFrom("load", "playing")}
            />

            <ChoiceOverlay
              choiceMenu={choiceMenu}
              onSelectChoice={handleSelectChoiceWithAudio}
              onHoverChoice={() => audioManagerRef.current?.playSfx("hover")}
            />

            <AffectionFeedback events={affectionEvents} characters={characters} />

            <HudLayer
              currentScene={currentScene}
              vars={vars}
              characters={characters}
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
            />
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
            canSaveNow={screen === "playing"}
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
