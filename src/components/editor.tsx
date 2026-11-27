"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  FileText,
  ScanLine,
  ImagePlus,
  Sparkles,
  Plus,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import { Modal, api, Spinner } from "./ui";
import type { Appliance } from "@/lib/vault";
import { categories } from "@/lib/validation";
type Draft = {
  name: string;
  category: string;
  brand: string;
  modelNumber: string;
  serialNumber: string;
  roomLocation: string;
  purchaseDate: string;
  purchasePrice: number | string;
  currency: string;
  retailerName: string;
  invoiceImageUrl?: string | null;
  serialStickerImageUrl?: string | null;
  productImageUrl?: string | null;
  brandSupportPhone: string;
  brandSupportEmail: string;
  brandSupportUrl: string;
  notes: string;
  extractionConfidence?: number | null;
  rawExtractedJson?: unknown;
  coverages: {
    componentName: string;
    durationMonths: number;
    startDate?: string;
  }[];
};
export function UploadSlot({
  label,
  kind,
  value,
  onChange,
}: {
  label: string;
  kind: "invoice" | "serial" | "product" | "receipt";
  value?: string | null;
  onChange: (url: string) => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const data = await api("/api/upload", form);
      onChange(data.url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const Icon =
    kind === "invoice" || kind === "receipt"
      ? FileText
      : kind === "serial"
        ? ScanLine
        : ImagePlus;
  return (
    <div>
      <div
        className={`upload-slot ${value ? "uploaded" : ""}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          upload(e.dataTransfer.files[0]);
        }}
      >
        {busy ? (
          <Spinner />
        ) : value ? (
          <CheckCircle2 size={26} />
        ) : (
          <Icon size={26} />
        )}
        <strong>{label}</strong>
        <small>
          {value
            ? "Document attached · replace below"
            : "Drop a file or browse"}
        </small>
        <div className="upload-actions">
          <label className="upload-button">
            Browse
            <input
              type="file"
              accept={
                kind === "invoice" || kind === "receipt"
                  ? "image/jpeg,image/png,image/webp,application/pdf"
                  : "image/jpeg,image/png,image/webp"
              }
              disabled={busy}
              onChange={(e) => upload(e.target.files?.[0])}
            />
          </label>
          <label className="upload-button" aria-label={`Take ${label} photo`}>
            <Camera size={15} />
            <input
              type="file"
              accept="image/*"
              capture="environment"
              disabled={busy}
              onChange={(e) => upload(e.target.files?.[0])}
            />
          </label>
        </div>
      </div>
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
export function ApplianceEditor({
  open,
  onClose,
  item,
}: {
  open: boolean;
  onClose: () => void;
  item?: Appliance;
}) {
  const router = useRouter();
  const initial: Draft = item
    ? {
        ...item,
        coverages: item.coverages.map((c) => ({
          componentName: c.componentName,
          durationMonths: c.durationMonths,
          startDate: c.startDate,
        })),
      }
    : {
        name: "",
        category: "OTHER",
        brand: "",
        modelNumber: "",
        serialNumber: "",
        roomLocation: "Living Room",
        purchaseDate: new Date().toISOString().slice(0, 10),
        purchasePrice: "",
        currency: "INR",
        retailerName: "",
        brandSupportPhone: "",
        brandSupportEmail: "",
        brandSupportUrl: "",
        notes: "",
        coverages: [
          { componentName: "Comprehensive Unit", durationMonths: 12 },
        ],
      };
  const [draft, setDraft] = useState<Draft>(initial),
    [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [warnings, setWarnings] = useState<string[]>([]),
    [readText, setReadText] = useState(""),
    [extractionMode, setExtractionMode] = useState(""),
    [verified, setVerified] = useState(false);
  function field<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setVerified(false);
  }
  async function extract() {
    setBusy("extract");
    setError("");
    try {
      const result = await api("/api/extract", {
        urls: [draft.invoiceImageUrl, draft.serialStickerImageUrl].filter(
          Boolean,
        ),
      });
      setReadText(result.rawText || "");
      setExtractionMode(result.mode);
      setDraft((prev) => ({
        ...prev,
        brand: result.brand || prev.brand,
        category: result.category,
        modelNumber: result.modelNumber || prev.modelNumber,
        serialNumber: result.serialNumber || prev.serialNumber,
        purchaseDate: result.purchaseDate || prev.purchaseDate,
        purchasePrice: result.purchasePrice ?? prev.purchasePrice,
        currency: result.currency,
        retailerName: result.retailerName || prev.retailerName,
        coverages: result.coverages.length ? result.coverages : prev.coverages,
        extractionConfidence: result.confidence,
        rawExtractedJson: result,
      }));
      setWarnings(
        result.warnings.length
          ? result.warnings
          : ["Review extracted details before saving."],
      );
      setVerified(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!verified) {
      setError(
        "Confirm that you have reviewed the details and warranty terms.",
      );
      return;
    }
    setBusy("save");
    setError("");
    try {
      const result = await api(
        item ? `/api/appliances/${item.id}` : "/api/appliances",
        draft,
        item ? "PUT" : "POST",
      );
      onClose();
      if (item) router.refresh();
      else window.location.assign(`/appliances/${result.id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  }
  const input = (
    label: string,
    key: keyof Draft,
    type = "text",
    required = false,
  ) => (
    <label className="field" key={key}>
      {label}
      <input
        type={type}
        required={required}
        value={String(draft[key] ?? "")}
        min={type === "number" ? 0 : undefined}
        step={type === "number" ? "0.01" : undefined}
        onChange={(e) => field(key, e.target.value as never)}
      />
    </label>
  );
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        item
          ? "Review appliance details"
          : "A safe place for your next appliance"
      }
      description="Capture the paperwork once. Find it in seconds, whenever you need it."
      wide
    >
      <form onSubmit={save} className="editor-form">
        <div className="step-heading">
          <span>1</span>
          <h3>Add your documents</h3>
          <small>Optional · up to 10 MB each</small>
        </div>
        <div className="upload-grid">
          <UploadSlot
            label="Invoice / bill"
            kind="invoice"
            value={draft.invoiceImageUrl}
            onChange={(v) => field("invoiceImageUrl", v)}
          />
          <UploadSlot
            label="Serial-number sticker"
            kind="serial"
            value={draft.serialStickerImageUrl}
            onChange={(v) => field("serialStickerImageUrl", v)}
          />
          <UploadSlot
            label="Appliance photo"
            kind="product"
            value={draft.productImageUrl}
            onChange={(v) => field("productImageUrl", v)}
          />
        </div>
        <div className="extract-row">
          <span>Read the bill, then check the details.</span>
          <button
            type="button"
            className="button secondary"
            disabled={
              !!busy || (!draft.invoiceImageUrl && !draft.serialStickerImageUrl)
            }
            onClick={extract}
          >
            {busy === "extract" ? <Spinner /> : <Sparkles size={16} />} Extract
            details
          </button>
        </div>
        {warnings.length > 0 && (
          <div className="notice amber-notice">
            <strong>
              {draft.extractionConfidence === 0
                ? "Manual review needed"
                : extractionMode === "local-ocr"
                  ? "Read locally · Review & verify"
                  : extractionMode === "gemini"
                    ? "Read with Gemini - Review & verify"
                    : "Review & verify"}{" "}
              · {Math.round((draft.extractionConfidence || 0) * 100)}%
              confidence
            </strong>
            {warnings.map((w, i) => (
              <p key={i}>{w}</p>
            ))}
          </div>
        )}
        {readText && (
          <details className="support-edit">
            <summary>Text read from bill</summary>
            <p className="small muted">
              Review the recognized text against your original bill.
              Unrecognized fields can be entered below.
            </p>
            <pre
              style={{
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
                fontSize: 12,
                maxHeight: 260,
                overflow: "auto",
              }}
            >
              {readText}
            </pre>
          </details>
        )}
        <div className="step-heading">
          <span>2</span>
          <h3>Make sure it’s right</h3>
        </div>
        <div className="form-grid">
          {input("Appliance name", "name", "text", true)}
          <label className="field">
            Category
            <select
              value={draft.category}
              onChange={(e) => field("category", e.target.value)}
            >
              {categories.map((c) => (
                <option value={c} key={c}>
                  {c.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          {input("Brand", "brand", "text", true)}
          {input("Model number", "modelNumber")}
          {input("Serial number — check each digit", "serialNumber")}
          {input("Room", "roomLocation", "text", true)}
          {input("Purchase date", "purchaseDate", "date", true)}
          {input("Purchase price", "purchasePrice", "number", true)}
          <label className="field">
            Currency
            <select
              value={draft.currency}
              onChange={(e) => field("currency", e.target.value)}
            >
              {["INR", "USD", "EUR", "GBP", "AED"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          {input("Retailer", "retailerName")}
        </div>
        <div className="step-heading">
          <span>3</span>
          <h3>Component warranties</h3>
        </div>
        <p className="muted small">
          Warranty dates are estimated from your purchase date—verify exact
          terms with brand support.
        </p>
        {draft.coverages.map((c, i) => (
          <div className="coverage-input" key={i}>
            <label className="field">
              Component
              <input
                required
                value={c.componentName}
                onChange={(e) =>
                  field(
                    "coverages",
                    draft.coverages.map((v, j) =>
                      j === i ? { ...v, componentName: e.target.value } : v,
                    ),
                  )
                }
              />
            </label>
            <label className="field">
              Months
              <input
                type="number"
                min="1"
                max="600"
                required
                value={c.durationMonths}
                onChange={(e) =>
                  field(
                    "coverages",
                    draft.coverages.map((v, j) =>
                      j === i
                        ? { ...v, durationMonths: Number(e.target.value) }
                        : v,
                    ),
                  )
                }
              />
            </label>
            <label className="field">
              Starts on
              <input
                type="date"
                required
                value={c.startDate || draft.purchaseDate}
                onChange={(e) =>
                  field(
                    "coverages",
                    draft.coverages.map((v, j) =>
                      j === i ? { ...v, startDate: e.target.value } : v,
                    ),
                  )
                }
              />
            </label>
            <button
              type="button"
              aria-label={`Remove ${c.componentName}`}
              className="icon-button"
              disabled={draft.coverages.length === 1}
              onClick={() =>
                field(
                  "coverages",
                  draft.coverages.filter((_, j) => i !== j),
                )
              }
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="text-button"
          onClick={() =>
            field("coverages", [
              ...draft.coverages,
              { componentName: "", durationMonths: 12 },
            ])
          }
        >
          <Plus size={15} /> Add component / extended AMC
        </button>
        <details className="support-edit">
          <summary>Brand support & notes</summary>
          <p className="muted small">
            Official support links are filled from our brand directory. You can
            override them here.
          </p>
          <div className="form-grid">
            {input("Support phone", "brandSupportPhone", "tel")}
            {input("Support email", "brandSupportEmail", "email")}
            {input("Official support URL", "brandSupportUrl", "url")}
          </div>
          <label className="field">
            Notes
            <textarea
              rows={3}
              value={draft.notes}
              onChange={(e) => field("notes", e.target.value)}
            />
          </label>
        </details>
        <label className="check-label">
          <input
            type="checkbox"
            checked={verified}
            onChange={(e) => setVerified(e.target.checked)}
          />
          I have checked the serial number, purchase details and warranty terms.
        </label>
        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button primary" disabled={!!busy}>
            {busy === "save" ? <Spinner /> : <ShieldIcon />}
            {item ? "Save verified details" : "Save to my vault"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
function ShieldIcon() {
  return <CheckCircle2 size={16} />;
}
