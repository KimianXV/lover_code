import { useEffect, useRef, useState } from "react";
import CssArtCanvas from "@/components/CssArtCanvas";
import type { ActiveCgState } from "@/engine/interpreter";

interface CgLayerProps {
  activeCg: ActiveCgState | null;
}

const CG_EXIT_MS = 400;

export default function CgLayer({ activeCg }: CgLayerProps) {
  const [renderedCg, setRenderedCg] = useState<ActiveCgState | null>(activeCg);
  const [isExiting, setIsExiting] = useState(false);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (activeCg) {
      if (exitTimerRef.current) {
        clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      setRenderedCg(activeCg);
      setIsExiting(false);
      return undefined;
    }

    if (renderedCg && !isExiting) {
      setIsExiting(true);
      exitTimerRef.current = setTimeout(() => {
        setRenderedCg(null);
        setIsExiting(false);
        exitTimerRef.current = null;
      }, CG_EXIT_MS);
    }

    return undefined;
  }, [activeCg, renderedCg, isExiting]);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    };
  }, []);

  if (!renderedCg) return null;

  return (
    <div
      id="layer-cg"
      className={`layer cg-layer ${isExiting ? "is-exiting" : ""}`.trim()}
      aria-label={renderedCg.title}
    >
      {renderedCg.src ? (
        <img
          key={renderedCg.src}
          src={renderedCg.src}
          alt={renderedCg.title}
          className="cg-layer-image"
          draggable={false}
        />
      ) : renderedCg.cssScene ? (
        <CssArtCanvas
          key={renderedCg.cssScene}
          preset={renderedCg.cssScene}
          className="cg-layer-image"
        />
      ) : null}
      <div className="cg-layer-vignette" aria-hidden="true" />
    </div>
  );
}
