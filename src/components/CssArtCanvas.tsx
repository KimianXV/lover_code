import type { CssScenePreset } from "@/schemas/storySchema";

interface CssArtCanvasProps {
  preset: CssScenePreset;
  className?: string;
}

export default function CssArtCanvas({ preset, className = "" }: CssArtCanvasProps) {
  if (preset === "deploy_train_rural" || preset === "deploy_train_city") {
    const isCity = preset === "deploy_train_city";
    return (
      <div className={`css-art-scene css-art-train ${isCity ? "is-city" : "is-rural"} ${className}`.trim()}>
        <div className="css-train-sky" />

        {isCity ? (
          <div className="css-train-skyline" aria-hidden="true">
            <span className="skyline-tower t1" />
            <span className="skyline-tower t2" />
            <span className="skyline-tower t3" />
            <span className="skyline-tower t4" />
            <span className="skyline-tower t5" />
          </div>
        ) : (
          <div className="css-train-hills" aria-hidden="true">
            <span className="rural-sun" />
            <span className="rural-hill h1" />
            <span className="rural-hill h2" />
          </div>
        )}

        <div className="css-train-bridge">
          <div className="css-train-body">
            <span className="train-badge">DEPLOY EXPRESS // {isCity ? "WEBÓPOLIS" : "LOCALHOST"}</span>
            <div className="train-windows">
              <span className="train-win is-lit" />
              <span className="train-win is-warm" />
              <span className="train-win is-lit" />
              <span className="train-win" />
            </div>
            <div className="train-headlight" />
          </div>
          <div className="css-train-rail" />
        </div>
      </div>
    );
  }

  if (preset === "blanket_important") {
    return (
      <div className={`css-art-scene css-art-blanket ${className}`.trim()}>
        <div className="blanket-loft-glow" />
        <div className="blanket-sofa-card">
          <div className="blanket-drape">
            <span className="blanket-tag">.sofa &#123; warmth: 100% !important; &#125;</span>
          </div>
          <div className="blanket-sofa-base" />
        </div>
      </div>
    );
  }

  if (preset === "compile_terminal") {
    return (
      <div className={`css-art-scene css-art-terminal ${className}`.trim()}>
        <div className="compile-terminal-window">
          <div className="terminal-topbar">
            <span className="term-dot is-red" />
            <span className="term-dot is-yellow" />
            <span className="term-dot is-green" />
            <span className="term-title">webopolis-east-cluster // recovery.sh</span>
          </div>
          <div className="terminal-lines">
            <p className="term-line is-warn">[ALERT] Setor Leste — queda crítica detectada</p>
            <p className="term-line">&gt; mount --structure heather_marshall.html</p>
            <p className="term-line is-pink">&gt; inject --grid criss_important.css</p>
            <p className="term-line is-gold">&gt; await jared_scott.rerouteAsync()</p>
          </div>
          <div className="terminal-progress-track">
            <div className="terminal-progress-fill" />
          </div>
          <span className="terminal-status">COMPILING LIVE PATCH... 98%</span>
        </div>
      </div>
    );
  }

  const focusPartner =
    preset === "compile_trio_html"
      ? "html"
      : preset === "compile_trio_js"
        ? "js"
        : "all";

  return (
    <div
      className={`css-art-scene css-art-trio focus-${focusPartner} ${className}`.trim()}
    >
      <div className="trio-energy-rings" />
      <div className="trio-nodes-row">
        <div className={`trio-node is-html ${focusPartner === "html" || focusPartner === "all" ? "is-boosted" : ""}`}>
          <span className="trio-code">&lt;html&gt;</span>
          <small>Heather Marshall</small>
        </div>

        <div className="trio-node is-css is-boosted">
          <span className="trio-code">.css &#123; &#125;</span>
          <small>Criss</small>
        </div>

        <div className={`trio-node is-js ${focusPartner === "js" || focusPartner === "all" ? "is-boosted" : ""}`}>
          <span className="trio-code">fn()</span>
          <small>Jared Scott</small>
        </div>
      </div>

      <div className="trio-core-banner">
        <span>&lt;LoverCode build=&quot;STABLE&quot; /&gt;</span>
      </div>
    </div>
  );
}
