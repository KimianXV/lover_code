import { useEffect, useRef, useState, type CSSProperties } from "react";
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

  let customStyle: CSSProperties | undefined;
  if (dataBg === "custom") {
    customStyle = { background: displayedBg };
  } else if (preset?.image) {
    customStyle = {
      backgroundImage: `url("${preset.image}")`,
      backgroundSize: "cover",
      backgroundPosition: "center"
    };
  }

  const labelText = preset
    ? `BG: ${preset.label} (${displayedBg})`
    : displayedBg && displayedBg !== "none"
      ? `BG: ${displayedBg}`
      : "BG: nenhum";

  return (
    <>
      <div
        id="layer-bg"
        className={`layer ${preset?.image ? "has-bg-image" : ""}`.trim()}
        data-bg={dataBg}
        style={customStyle}
      >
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
