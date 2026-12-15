import type { EngineState } from "./interpreter";

const BG_PALETTES: Record<string, [string, string]> = {
  dream: ["#f472b6", "#60a5fa"],
  bedroom: ["#fbbf24", "#7c2d12"],
  rural: ["#34d399", "#065f46"],
  station: ["#1e293b", "#312e81"],
  loft: ["#0f172a", "#1e293b"],
  loft_alert: ["#7f1d1d", "#180a12"],
  cafe: ["#78350f", "#292524"],
  city: ["#1d4ed8", "#0f172a"]
};

const CHAR_COLORS: Record<string, { fill: string; code: string }> = {
  css: { fill: "#ff6fa5", code: ".css" },
  html: { fill: "#ff7b54", code: "<html>" },
  js: { fill: "#eab308", code: "fn()" }
};

/**
 * Gera uma miniatura 16:9 leve (data URL JPEG) representando fielmente o estado visual
 * do palco no momento do Save (cenário, filtros, personagens nos slots e caixa de fala).
 */
export function captureStageThumbnail(state: EngineState): string | undefined {
  if (typeof document === "undefined") return undefined;

  try {
    const canvas = document.createElement("canvas");
    canvas.width = 240;
    canvas.height = 135;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    // 1. Fundo
    const [c1, c2] = BG_PALETTES[state.background] ?? ["#1e293b", "#090b14"];
    const grad = ctx.createLinearGradient(0, 0, 240, 135);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 240, 135);

    // 2. Filtro ou Alerta ativo
    if (state.activeOverlays?.includes("alertStrobe")) {
      ctx.fillStyle = "rgba(239, 68, 68, 0.28)";
      ctx.fillRect(0, 0, 240, 135);
    } else if (state.activeFilter?.preset === "grayscale") {
      ctx.fillStyle = "rgba(15, 23, 42, 0.42)";
      ctx.fillRect(0, 0, 240, 135);
    }

    // 3. Se houver CG ativa, destaca banner central de CG
    if (state.activeCg) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
      ctx.fillRect(24, 24, 192, 64);
      ctx.strokeStyle = "#ff6fa5";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(24, 24, 192, 64);

      ctx.fillStyle = "#fbcfe8";
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(`✦ CG: ${state.activeCg.title.slice(0, 22)}`, 120, 60);
    } else {
      // 4. Sprites posicionados nos slots left / center / right
      const slotPositions: Array<{ key: "left" | "center" | "right"; x: number }> = [
        { key: "left", x: 46 },
        { key: "center", x: 120 },
        { key: "right", x: 194 }
      ];

      for (const { key, x } of slotPositions) {
        const charSlot = state.characters[key];
        if (!charSlot) continue;
        const meta = CHAR_COLORS[charSlot.id] ?? { fill: "#93c5fd", code: charSlot.id };

        ctx.fillStyle = meta.fill;
        ctx.beginPath();
        ctx.roundRect(x - 22, 26, 44, 68, 8);
        ctx.fill();

        ctx.fillStyle = "rgba(9, 11, 20, 0.62)";
        ctx.fillRect(x - 18, 56, 36, 16);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 9px monospace";
        ctx.textAlign = "center";
        ctx.fillText(meta.code, x, 67);
      }
    }

    // 5. Miniatura da caixa de diálogo inferior
    ctx.fillStyle = "rgba(10, 13, 24, 0.88)";
    ctx.fillRect(10, 96, 220, 32);
    ctx.strokeStyle = state.dialogueLine?.color || "rgba(255, 111, 165, 0.6)";
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 96, 220, 32);

    ctx.fillStyle = state.dialogueLine?.color || "#fbcfe8";
    ctx.font = "bold 8px sans-serif";
    ctx.textAlign = "left";
    const label =
      state.waitingType === "choice"
        ? "▸ Escolha"
        : state.dialogueLine?.speaker || state.currentScene || "Cena";
    ctx.fillText(label.slice(0, 26), 17, 108);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "8px sans-serif";
    const snippet = (state.dialogueLine?.text || state.choiceMenu?.prompt || "")
      .replace(/\{[^}]+\}/g, "")
      .slice(0, 34);
    ctx.fillText(snippet, 17, 121);

    const url = canvas.toDataURL("image/jpeg", 0.78);
    return url.startsWith("data:image/") ? url : undefined;
  } catch {
    return undefined;
  }
}
