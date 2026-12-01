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
import { extractionFormDetails } from "@/lib/extraction-form";
import { coverageDates } from "@/lib/warranty";
import { EvidenceView } from "./evidence";
import { categories } from "@/lib/validation";
type Draft = {
  name: string;
  category: string;
  brand: string;
  modelNumber: string;
  serialNumber: string;
  roomLocation: string;
  purchaseDate: string;
  purchaseDateVerified: boolean;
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
    startBasis?: "PURCHASE" | "AFTER_STANDARD" | "CUSTOM" | "UNKNOWN";
    standardMonths?: number;
    isEstimate?: boolean;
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
          startBasis: c.startBasis,
          standardMonths: c.standardMonths,
          isEstimate: c.isEstimate,
        })),
      }
    : {
        name: "",
        category: "OTHER",
        brand: "",
        modelNumber: "",
        serialNumber: "",
        roomLocation: "Unassigned",
        purchaseDate: "",
        purchaseDateVerified: false,
        purchasePrice: "",
        currency: "INR",
        retailerName: "",
        brandSupportPhone: "",
        brandSupportEmail: "",
        brandSupportUrl: "",
        notes: "",
        coverages: [
          {
            componentName: "Comprehensive Unit",
            durationMonths: 12,
            isEstimate: true,
            startBasis: "PURCHASE",
            standardMonths: 0,
          },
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
    setDraft((prev) => ({
      ...prev,
      [key]: value,
      ...(key === "purchaseDate" || (key === "purchaseDateVerified" && !value)
        ? {
            purchaseDateVerified: false,
            coverages: prev.coverages.map((c) => ({ ...c, isEstimate: true })),
          }
        : {}),
    }));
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
        ...extractionFormDetails(prev, result),
        serialNumber: result.serialNumber || prev.serialNumber,
        purchaseDate: result.purchaseDate || prev.purchaseDate,
        purchaseDateVerified:
          result.purchaseDate && result.purchaseDate !== prev.purchaseDate
            ? false
            : prev.purchaseDateVerified,
        purchasePrice: result.purchasePrice ?? prev.purchasePrice,
        currency: result.currency,
        retailerName: result.retailerName || prev.retailerName,
        coverages: result.coverages.length
          ? result.coverages.map((c: Draft["coverages"][number]) => ({
              ...c,
              isEstimate: true,
              startBasis: c.startBasis || "UNKNOWN",
              standardMonths: c.standardMonths || 0,
            }))
          : prev.coverages.map((c) => ({
              ...c,
              isEstimate:
                result.purchaseDate && result.purchaseDate !== prev.purchaseDate
                  ? true
                  : c.isEstimate,
            })),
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
                  : extractionMode === "vision"
                    ? "Read with OpenAI - Review & verify"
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
        <EvidenceView
          raw={draft.rawExtractedJson}
          fallbackSources={[
            draft.invoiceImageUrl,
            draft.serialStickerImageUrl,
          ].filter((url): url is string => Boolean(url))}
        />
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
          {input("Purchase date", "purchaseDate", "date")}
          <label className="check-label">
            <input
              type="checkbox"
              checked={draft.purchaseDateVerified}
              disabled={!draft.purchaseDate}
              onChange={(e) => field("purchaseDateVerified", e.target.checked)}
            />
            I checked this purchase date against my document.
          </label>
          {!draft.purchaseDate && (
            <p className="small muted">
              Purchase date unknown. Leave it blank; coverage dates and
              reminders will wait for verification.
            </p>
          )}
          {!draft.serialNumber && (
            <p className="small muted">
              Serial number missing. Upload the manufacturer sticker and extract
              again; invoice item codes are not serial numbers.
            </p>
          )}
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
          <div className="form-grid notice" key={i}>
            <p className="small">
              <strong>
                {c.isEstimate !== false
                  ? "Estimate - terms not verified"
                  : "Terms verified by you"}
              </strong>
            </p>
            <label className="field">
              Component
              <input
                required
                value={c.componentName}
                onChange={(e) =>
                  field(
                    "coverages",
                    draft.coverages.map((v, j) =>
                      j === i
                        ? {
                            ...v,
                            componentName: e.target.value,
                            isEstimate: true,
                          }
                        : v,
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
                        ? {
                            ...v,
                            durationMonths: Number(e.target.value),
                            isEstimate: true,
                          }
                        : v,
                    ),
                  )
                }
              />
            </label>
            <label className="field">
              Coverage starts
              <select
                value={c.startBasis || "PURCHASE"}
                onChange={(e) =>
                  field(
                    "coverages",
                    draft.coverages.map((v, j) =>
                      j === i
                        ? {
                            ...v,
                            startBasis: e.target.value as
                              | "PURCHASE"
                              | "AFTER_STANDARD"
                              | "CUSTOM"
                              | "UNKNOWN",
                            isEstimate: true,
                          }
                        : v,
                    ),
                  )
                }
              >
                <option value="UNKNOWN">
                  Not stated - select a start rule
                </option>
                <option value="PURCHASE">At purchase</option>
                <option value="AFTER_STANDARD">After standard coverage</option>
                <option value="CUSTOM">On a specific date</option>
              </select>
            </label>
            {c.startBasis === "AFTER_STANDARD" && (
              <label className="field">
                Standard coverage months
                <input
                  type="number"
                  min="1"
                  max="600"
                  required
                  value={c.standardMonths || ""}
                  onChange={(e) =>
                    field(
                      "coverages",
                      draft.coverages.map((v, j) =>
                        j === i
                          ? {
                              ...v,
                              standardMonths: Number(e.target.value),
                              isEstimate: true,
                            }
                          : v,
                      ),
                    )
                  }
                />
              </label>
            )}
            <label className="field">
              Starts on
              <input
                type="date"
                required={c.startBasis === "CUSTOM"}
                readOnly={c.startBasis !== "CUSTOM"}
                value={coverageDates(draft.purchaseDate, c).startDate}
                onChange={(e) =>
                  field(
                    "coverages",
                    draft.coverages.map((v, j) =>
                      j === i
                        ? { ...v, startDate: e.target.value, isEstimate: true }
                        : v,
                    ),
                  )
                }
              />
            </label>
            <label className="check-label">
              <input
                type="checkbox"
                checked={c.isEstimate === false}
                disabled={
                  !draft.purchaseDateVerified ||
                  !coverageDates(draft.purchaseDate, c).startDate ||
                  (c.startBasis === "AFTER_STANDARD" && !c.standardMonths)
                }
                onChange={(e) =>
                  field(
                    "coverages",
                    draft.coverages.map((v, j) =>
                      j === i ? { ...v, isEstimate: !e.target.checked } : v,
                    ),
                  )
                }
              />
              I verified this warranty duration and start rule.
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
              {
                componentName: "",
                durationMonths: 12,
                isEstimate: true,
                startBasis: "UNKNOWN",
                standardMonths: 0,
              },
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
          I reviewed the available details; missing information remains
          unverified.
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
