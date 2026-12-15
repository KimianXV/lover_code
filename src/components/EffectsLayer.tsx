import type { CSSProperties } from "react";
import type { FxTriggerEvent } from "@/engine/interpreter";
import type { OverlayId } from "@/schemas/storySchema";

interface EffectsLayerProps {
  position: "back" | "front";
  activeOverlays: OverlayId[];
  activeFx?: FxTriggerEvent | null;
  disableFlashes?: boolean;
}

const GEO_PARTICLES = Array.from({ length: 10 }, (_, idx) => idx);
const DUST_PARTICLES = Array.from({ length: 14 }, (_, idx) => idx);
const RAIN_COLUMNS = [
  "01 async { }",
  "await fetch()",
  "z-index: 99;",
  "<html> </div>",
  "!important",
  "Promise.all()",
  "display: grid",
  "event.target",
  "#FF6FA5 100%",
  "const love = 1"
];
const SPARKLE_ITEMS = Array.from({ length: 10 }, (_, idx) => idx);
const REQUEST_STREAKS = [
  "GET /webopolis/avenue HTTP/2",
  "POST /events/async 200 OK",
  "WS://grid.column/fast",
  "PATCH /dom/layout 1000req/s",
  "GET /components/crowd",
  "await Promise.race(traffic)"
];

export default function EffectsLayer({
  position,
  activeOverlays,
  activeFx,
  disableFlashes = false
}: EffectsLayerProps) {
  const hasOverlay = (id: OverlayId) => activeOverlays.includes(id);

  if (position === "back") {
    return (
      <div className="layer vfx-layer-back" aria-hidden="true">
        {hasOverlay("geoShapes") && (
          <div className="vfx-overlay vfx-geo-shapes">
            {GEO_PARTICLES.map((idx) => (
              <span
                key={idx}
                className={`geo-particle shape-${idx % 4}`}
                style={
                  {
                    "--p-left": `${8 + ((idx * 9) % 84)}%`,
                    "--p-delay": `${(idx * 0.65).toFixed(2)}s`,
                    "--p-dur": `${7 + (idx % 5) * 1.4}s`
                  } as CSSProperties
                }
              />
            ))}
          </div>
        )}

        {hasOverlay("goldenDust") && (
          <div className="vfx-overlay vfx-golden-dust">
            {DUST_PARTICLES.map((idx) => (
              <span
                key={idx}
                className="dust-mote"
                style={
                  {
                    "--m-left": `${5 + ((idx * 7) % 90)}%`,
                    "--m-top": `${12 + ((idx * 13) % 75)}%`,
                    "--m-delay": `${(idx * 0.45).toFixed(2)}s`,
                    "--m-dur": `${4.5 + (idx % 4) * 1.2}s`
                  } as CSSProperties
                }
              />
            ))}
          </div>
        )}

        {hasOverlay("dataRain") && (
          <div className="vfx-overlay vfx-data-rain">
            {RAIN_COLUMNS.map((label, idx) => (
              <span
                key={idx}
                className="data-rain-stream"
                style={
                  {
                    "--r-left": `${4 + idx * 9.6}%`,
                    "--r-delay": `${((idx * 0.37) % 2.4).toFixed(2)}s`,
                    "--r-dur": `${2.8 + (idx % 4) * 0.55}s`
                  } as CSSProperties
                }
              >
                {label}
              </span>
            ))}
          </div>
        )}

        {hasOverlay("neonFlicker") && !disableFlashes && (
          <div className="vfx-overlay vfx-neon-flicker" />
        )}

        {hasOverlay("requestStreaks") && (
          <div className="vfx-overlay vfx-request-streaks">
            {REQUEST_STREAKS.map((reqText, idx) => (
              <span
                key={idx}
                className={`request-streak-line ${idx % 2 === 1 ? "is-reverse" : ""}`}
                style={
                  {
                    "--rs-top": `${22 + idx * 10}%`,
                    "--rs-delay": `${(idx * 0.28).toFixed(2)}s`,
                    "--rs-dur": `${1.35 + (idx % 3) * 0.35}s`
                  } as CSSProperties
                }
              >
                {reqText}
              </span>
            ))}
          </div>
        )}

        {hasOverlay("sparkles") && (
          <div className="vfx-overlay vfx-sparkles">
            {SPARKLE_ITEMS.map((idx) => (
              <span
                key={idx}
                className="sparkle-star"
                style={
                  {
                    "--s-left": `${12 + ((idx * 8.3) % 76)}%`,
                    "--s-top": `${15 + ((idx * 11) % 62)}%`,
                    "--s-delay": `${(idx * 0.3).toFixed(2)}s`
                  } as CSSProperties
                }
              >
                ✦
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  const fxStyle = activeFx
    ? ({
        "--fx-duration": `${activeFx.duration}ms`,
        "--fx-color": activeFx.color || "#ffffff"
      } as CSSProperties)
    : undefined;

  return (
    <div className="layer vfx-layer-front" aria-hidden="true">
      {hasOverlay("alertStrobe") && (
        <div
          className={`vfx-overlay vfx-alert-strobe ${disableFlashes ? "is-static-safe" : ""}`.trim()}
        />
      )}
      {hasOverlay("scanlines") && <div className="vfx-overlay vfx-scanlines" />}

      {activeFx && activeFx.effect === "flash" && !disableFlashes && (
        <div key={activeFx.id} className="vfx-instant-flash" style={fxStyle} />
      )}

      {activeFx && activeFx.effect === "heartbeat" && (
        <div key={activeFx.id} className="vfx-instant-heartbeat" style={fxStyle} />
      )}

      {activeFx && activeFx.effect === "borderPulse" && (
        <div key={activeFx.id} className="vfx-instant-border-pulse" style={fxStyle} />
      )}

      {activeFx && activeFx.effect === "glitch" && !disableFlashes && (
        <div key={activeFx.id} className="vfx-instant-glitch" style={fxStyle} />
      )}

      {activeFx && activeFx.effect === "blink" && (
        <div key={activeFx.id} className="vfx-instant-blink" style={fxStyle}>
          <div className="eyelid eyelid-top" />
          <div className="eyelid eyelid-bottom" />
        </div>
      )}
    </div>
  );
}
