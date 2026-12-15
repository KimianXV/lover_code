import { BACKGROUNDS } from "@/data";
import {
  AUTOSAVE_SLOT_ID,
  QUICKSAVE_SLOT_ID,
  SAVE_SLOTS_COUNT,
  type SaveSlotRecord,
  type SaveSlotsMap
} from "@/engine/saveSystem";

interface SaveLoadModalProps {
  mode: "save" | "load";
  savesMap: SaveSlotsMap;
  onSaveSlot: (slotId: number) => void;
  onLoadSlot: (slotId: number) => void;
  onDeleteSlot: (slotId: number) => void;
  onSwitchMode?: (mode: "save" | "load") => void;
  canSaveNow: boolean;
  onClose: () => void;
}

function formatSaveDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return iso;
  }
}

export default function SaveLoadModal({
  mode,
  savesMap,
  onSaveSlot,
  onLoadSlot,
  onDeleteSlot,
  onSwitchMode,
  canSaveNow,
  onClose
}: SaveLoadModalProps) {
  const manualSlotIds = Array.from({ length: SAVE_SLOTS_COUNT }, (_, idx) => idx + 1);
  const autosaveRecord: SaveSlotRecord | undefined = savesMap[String(AUTOSAVE_SLOT_ID)];
  const quicksaveRecord: SaveSlotRecord | undefined = savesMap[String(QUICKSAVE_SLOT_ID)];

  const renderSlotCard = (
    slotId: number,
    specialKind?: "autosave" | "quicksave"
  ) => {
    const record = savesMap[String(slotId)];
    const isSpecial = Boolean(specialKind);
    const slotTitle =
      specialKind === "autosave"
        ? "Autosave Automático"
        : specialKind === "quicksave"
          ? "Quick Save (F5)"
          : `Slot ${slotId}`;
    const bgLabel = record ? BACKGROUNDS[record.background]?.label ?? record.background : "";

    return (
      <div
        key={slotId}
        className={`save-slot-card ${record ? "is-filled" : "is-empty"} ${
          isSpecial ? "is-autosave" : ""
        }`}
      >
        <div className="save-slot-thumb" data-bg={record?.background ?? "none"}>
          {record?.thumbnail && (
            <img
              src={record.thumbnail}
              alt={`Miniatura do ${slotTitle}`}
              className="save-slot-thumb-img"
              draggable={false}
            />
          )}
          <span className="save-slot-badge">{slotTitle}</span>
          {record && <span className="save-slot-bg-tag">{bgLabel}</span>}
        </div>

        <div className="save-slot-info">
          {record ? (
            <>
              <div className="save-slot-meta">
                <span className="save-slot-date">{formatSaveDate(record.savedAt)}</span>
                <span className="save-slot-affection">
                  ♥ Heather {record.affectionSummary.html} • Jared {record.affectionSummary.js}
                </span>
              </div>
              <p className="save-slot-preview">
                <strong>{record.speakerPreview}:</strong> {record.textPreview}
              </p>
            </>
          ) : (
            <p className="save-slot-empty-text">— Slot vazio —</p>
          )}
        </div>

        <div className="save-slot-actions">
          {mode === "save" && !isSpecial && (
            <button
              type="button"
              className="modal-primary-action"
              onClick={() => onSaveSlot(slotId)}
            >
              {record ? "Sobrescrever" : "Salvar"}
            </button>
          )}

          {mode === "load" && (
            <button
              type="button"
              className="modal-primary-action"
              disabled={!record}
              onClick={() => onLoadSlot(slotId)}
            >
              Carregar
            </button>
          )}

          {record && !isSpecial && (
            <button
              type="button"
              className="ui-btn save-delete-btn"
              title={`Apagar ${slotTitle}`}
              onClick={() => onDeleteSlot(slotId)}
            >
              🗑
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={mode === "save" ? "Salvar Jogo" : "Carregar Jogo"}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-card modal-card-wide">
        <div className="modal-header">
          <div className="modal-tabs">
            {canSaveNow && onSwitchMode ? (
              <>
                <button
                  type="button"
                  className={`modal-tab-btn ${mode === "save" ? "is-active" : ""}`}
                  onClick={() => onSwitchMode("save")}
                >
                  Salvar Jogo
                </button>
                <button
                  type="button"
                  className={`modal-tab-btn ${mode === "load" ? "is-active" : ""}`}
                  onClick={() => onSwitchMode("load")}
                >
                  Carregar Jogo
                </button>
              </>
            ) : (
              <h2 className="modal-title">
                {mode === "save" ? "Salvar Jogo" : "Carregar Jogo"}
              </h2>
            )}
          </div>

          <span className="modal-esc-hint">F5 Quick Save • F9 Quick Load</span>

          <button type="button" className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="save-slots-list">
          {mode === "load" && quicksaveRecord && renderSlotCard(QUICKSAVE_SLOT_ID, "quicksave")}
          {mode === "load" && autosaveRecord && renderSlotCard(AUTOSAVE_SLOT_ID, "autosave")}
          {manualSlotIds.map((id) => renderSlotCard(id))}
        </div>

        <div className="modal-footer is-end">
          <button type="button" className="ui-btn" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
