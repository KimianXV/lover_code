import { useEffect, useState } from "react";
import type { ActiveChoiceMenu, ActiveChoiceOption } from "@/engine/interpreter";

interface ChoiceOverlayProps {
  choiceMenu: ActiveChoiceMenu | null;
  isBlocked?: boolean;
  onSelectChoice: (option: ActiveChoiceOption) => void;
  onHoverChoice?: () => void;
}

export default function ChoiceOverlay({
  choiceMenu,
  isBlocked = false,
  onSelectChoice,
  onHoverChoice
}: ChoiceOverlayProps) {
  const [focusedIndex, setFocusedIndex] = useState(0);

  useEffect(() => {
    setFocusedIndex(0);
  }, [choiceMenu]);

  useEffect(() => {
    if (!choiceMenu || choiceMenu.options.length === 0 || isBlocked) return undefined;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const count = choiceMenu.options.length;

      if (event.code === "ArrowDown" || event.code === "KeyS") {
        event.preventDefault();
        onHoverChoice?.();
        setFocusedIndex((prev) => (prev + 1) % count);
        return;
      }

      if (event.code === "ArrowUp" || event.code === "KeyW") {
        event.preventDefault();
        onHoverChoice?.();
        setFocusedIndex((prev) => (prev - 1 + count) % count);
        return;
      }

      if (event.code === "Enter" || event.code === "Space") {
        event.preventDefault();
        const chosen = choiceMenu.options[focusedIndex];
        if (chosen) {
          onSelectChoice(chosen);
        }
        return;
      }

      if (event.key >= "1" && event.key <= "9") {
        const idx = Number(event.key) - 1;
        if (idx < count) {
          event.preventDefault();
          onSelectChoice(choiceMenu.options[idx]);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [choiceMenu, focusedIndex, isBlocked, onSelectChoice, onHoverChoice]);

  if (!choiceMenu) {
    return null;
  }

  return (
    <div
      id="layer-choices"
      className="layer"
      role="dialog"
      aria-label="Escolhas"
      onClick={(e) => e.stopPropagation()}
    >
      <div id="choices-container" className="choices-container">
        {choiceMenu.prompt && <div className="choice-prompt">{choiceMenu.prompt}</div>}

        {choiceMenu.options.map((opt, idx) => {
          const isFocused = idx === focusedIndex;
          return (
            <button
              key={opt.id}
              type="button"
              className={`choice-btn ${isFocused ? "is-focused" : ""}`}
              onMouseEnter={() => {
                if (focusedIndex !== idx) {
                  onHoverChoice?.();
                  setFocusedIndex(idx);
                }
              }}
              onClick={(e) => {
                e.currentTarget.blur();
                onSelectChoice(opt);
              }}
            >
              <span className="choice-index" aria-hidden="true">
                {idx + 1}
              </span>
              <span className="choice-text">{opt.displayText}</span>
              <span className="choice-arrow" aria-hidden="true">
                ▸
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
