import { useEffect } from "react";
import type { ActiveTitleCardState } from "@/engine/interpreter";

interface TitleCardOverlayProps {
  titleCard: ActiveTitleCardState | null;
  skipMode: boolean;
  isPaused: boolean;
  onComplete: () => void;
}

export default function TitleCardOverlay({
  titleCard,
  skipMode,
  isPaused,
  onComplete
}: TitleCardOverlayProps) {
  useEffect(() => {
    if (!titleCard || isPaused) return undefined;
    const waitMs = skipMode ? 120 : titleCard.duration;
    const timer = setTimeout(() => {
      onComplete();
    }, waitMs);
    return () => clearTimeout(timer);
  }, [titleCard, skipMode, isPaused, onComplete]);

  if (!titleCard) return null;

  return (
    <div
      className="layer title-card-overlay"
      role="button"
      tabIndex={0}
      aria-label={`${titleCard.title}${titleCard.subtitle ? ` — ${titleCard.subtitle}` : ""}`}
      onClick={(e) => {
        e.stopPropagation();
        onComplete();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          onComplete();
        }
      }}
    >
      <div className="title-card-inner">
        <span className="title-card-code-tag">&lt;chapter&gt;</span>
        <h2 className="title-card-heading">{titleCard.title}</h2>
        {titleCard.subtitle && <p className="title-card-subtitle">{titleCard.subtitle}</p>}
        <span className="title-card-code-tag">&lt;/chapter&gt;</span>
      </div>
    </div>
  );
}
