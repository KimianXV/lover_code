import type { ActiveCgState } from "@/engine/interpreter";

interface CgLayerProps {
  activeCg: ActiveCgState | null;
}

export default function CgLayer({ activeCg }: CgLayerProps) {
  if (!activeCg) return null;

  return (
    <div id="layer-cg" className="layer cg-layer" aria-label={activeCg.title}>
      <img
        key={activeCg.src}
        src={activeCg.src}
        alt={activeCg.title}
        className="cg-layer-image"
        draggable={false}
      />
      <div className="cg-layer-vignette" aria-hidden="true" />
    </div>
  );
}
