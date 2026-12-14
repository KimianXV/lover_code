import { useEffect, useRef, useState } from "react";
import { BACKGROUNDS } from "@/data";

interface BackgroundLayerProps {
  background: string;
}

const FADE_HALF_MS = 230;

export default function BackgroundLayer({ background }: BackgroundLayerProps) {
  const [displayedBg, setDisplayedBg] = useState(background);
  const [curtainOpaque, setCurtainOpaque] = useState(false);
  const prevBgRef = useRef(background);

  // Transição suave para preto quando o cenário troca de um fundo ativo para outro
  useEffect(() => {
    const prev = prevBgRef.current;
    if (prev === background) return undefined;
    prevBgRef.current = background;

    // Na carga inicial ("none" -> primeiro cenário), entra direto sem piscar preto
    if (prev === "none" || background === "none") {
      setDisplayedBg(background);
      return undefined;
    }

    setCurtainOpaque(true);
    const swapTimer = setTimeout(() => {
      setDisplayedBg(background);
      setCurtainOpaque(false);
    }, FADE_HALF_MS);

    return () => clearTimeout(swapTimer);
  }, [background]);

  const preset = BACKGROUNDS[displayedBg];
  const dataBg = preset
    ? displayedBg
    : displayedBg && displayedBg !== "none"
      ? "custom"
      : "none";
  const customStyle = dataBg === "custom" ? { background: displayedBg } : undefined;

  const labelText = preset
    ? `BG: ${preset.label} (${displayedBg})`
    : displayedBg && displayedBg !== "none"
      ? `BG: ${displayedBg}`
      : "BG: nenhum";

  return (
    <>
      <div id="layer-bg" className="layer" data-bg={dataBg} style={customStyle}>
        <div className="bg-ambient-vignette" aria-hidden="true" />
        {import.meta.env.DEV && (
          <span id="bg-label" className="bg-placeholder-tag">
            {labelText}
          </span>
        )}
      </div>

      <div
        className={`scene-fade-curtain ${curtainOpaque ? "is-opaque" : ""}`}
        aria-hidden="true"
      />
    </>
  );
}
