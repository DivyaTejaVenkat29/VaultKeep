"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  Download,
  Edit3,
  ShieldCheck,
  Phone,
  ExternalLink,
  Plus,
  FileText,
  ScanLine,
  Image,
  ZoomIn,
  ZoomOut,
  Trash2,
  Wrench,
  Mail,
  Package,
} from "lucide-react";
import type { Appliance } from "@/lib/vault";
import {
  daysRemaining,
  dateLabel,
  money,
  coverageBasisLabel,
} from "@/lib/warranty";
import { claimReadiness } from "@/lib/readiness";
import { EvidenceView } from "./evidence";
import { ApplianceEditor, UploadSlot } from "./editor";
import { Modal, CopyButton, Upgrade, api, Spinner } from "./ui";
export function Detail({ item, plan }: { item: Appliance; plan: string }) {
  const ready = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const router = useRouter(),
    [edit, setEdit] = useState(false),
    [service, setService] = useState(false),
    [upgrade, setUpgrade] = useState(false),
    [confirm, setConfirm] = useState(false),
    [doc, setDoc] = useState<{ title: string; url: string } | null>(null),
    [zoom, setZoom] = useState(1),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [receipt, setReceipt] = useState<string>();
  const readiness = claimReadiness(item);
  const snippet = `${item.brand} ${item.name}\nModel: ${item.modelNumber}\nSerial #: ${item.serialNumber}\nPurchased: ${item.purchaseDate}\nRetailer: ${item.retailerName}`;
  async function pdf() {
    if (plan !== "PRO") {
      setUpgrade(true);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/appliances/${item.id}/claim-packet`);
      if (!response.ok) throw new Error((await response.json()).error);
      const url = URL.createObjectURL(await response.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `VaultKeep-${item.brand}-claim-packet.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function saveService(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await api(`/api/appliances/${item.id}/services`, {
        ...Object.fromEntries(form),
        receiptImageUrl: receipt,
        nextServiceDate: form.get("nextServiceDate") || null,
      });
      setService(false);
      setReceipt(undefined);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Link href="/appliances" className="back-link">
        <ArrowLeft size={16} /> Back to your appliances
      </Link>
      <section className="page-heading">
        <div>
          <div className="eyebrow">
            {item.brand} · {item.roomLocation}
          </div>
          <h1>{item.name}</h1>
          <p>All the little details. Ready for life’s unexpected moments.</p>
        </div>
        <div className="action-row">
          <button
            className="button secondary"
            disabled={!ready}
            onClick={() => setEdit(true)}
          >
            <Edit3 size={16} /> Edit details
          </button>
          <button className="button primary" onClick={pdf} disabled={busy}>
            {busy ? <Spinner /> : <Download size={16} />} Claim packet{" "}
            {plan !== "PRO" && <span className="pro-chip">PRO</span>}
          </button>
        </div>
      </section>
      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}
      {item.reviewStatus === "PENDING_REVIEW" && (
        <div className="notice amber-notice">
          <strong>This forwarded appliance needs your review.</strong>
          <p>
            Purchase details and coverage may be incomplete or unverified. Open
            Edit details to confirm the original document.
          </p>
          <button
            className="text-button"
            disabled={!ready}
            onClick={() => setEdit(true)}
          >
            Review & verify →
          </button>
        </div>
      )}
      <section className="panel" aria-label="Claim readiness">
        <h2>Claim readiness</h2>
        <p>
          {readiness.filter((c) => c.ready).length} of {readiness.length}{" "}
          preparation checks complete. This does not guarantee claim approval.
        </p>
        <div className="form-grid">
          {readiness.map((check) => (
            <div className="notice" key={check.key}>
              <strong>
                {check.ready ? "Complete: " : "Missing: "}
                {check.label}
              </strong>
              {!check.ready && (
                <button
                  className="text-button"
                  disabled={!ready}
                  onClick={() => setEdit(true)}
                >
                  {check.action}
                </button>
              )}
            </div>
          ))}
        </div>
        <EvidenceView
          raw={item.rawExtractedJson}
          fallbackSources={[
            item.invoiceImageUrl,
            item.serialStickerImageUrl,
          ].filter((url): url is string => Boolean(url))}
        />
      </section>
      <div className="detail-grid">
        <div className="detail-main">
          <section className="panel appliance-summary">
            <div
              className={`detail-product scene-${item.category.toLowerCase()}`}
            >
              {item.productImageUrl ? (
                <img src={item.productImageUrl} alt={item.name} />
              ) : (
                <Package size={80} />
              )}
            </div>
            <div className="summary-fields">
              <span className="badge mint">
                {item.category.replaceAll("_", " ")}
              </span>
              <h2>
                {item.brand} {item.modelNumber}
              </h2>
              <div className="serial-detail">
                <span>Serial number</span>
                <strong>{item.serialNumber || "Not recorded"}</strong>
                <CopyButton
                  text={item.serialNumber}
                  compact
                  label="Copy serial number"
                />
              </div>
              <div className="metadata-grid">
                <div>
                  <small>Purchased on</small>
                  <strong>{dateLabel(item.purchaseDate)}</strong>
                  {!item.purchaseDateVerified && (
                    <span className="badge amber">Not verified</span>
                  )}
                </div>
                <div>
                  <small>Purchase price</small>
                  <strong>{money(item.purchasePrice, item.currency)}</strong>
                </div>
                <div>
                  <small>Retailer</small>
                  <strong>{item.retailerName || "Not recorded"}</strong>
                </div>
                <div>
                  <small>Room</small>
                  <strong>{item.roomLocation}</strong>
                </div>
              </div>
            </div>
          </section>
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>
                  <ShieldCheck size={21} /> Every layer of protection
                </h2>
                <p>Separate components. A clearer picture of your coverage.</p>
              </div>
            </div>
            <div className="coverage-list">
              {item.coverages.map((c) => {
                const days = daysRemaining(c.endDate),
                  total =
                    (Date.parse(c.endDate) - Date.parse(c.startDate)) /
                    86400000;
                return (
                  <div className="coverage" key={c.id}>
                    <div className="coverage-title">
                      <strong>{c.componentName}</strong>
                      <span
                        className={`badge ${c.status === "EXPIRED" ? "gray" : c.status === "EXPIRING_SOON" ? "amber" : "mint"}`}
                      >
                        {c.status === "UNKNOWN"
                          ? "Unverified estimate"
                          : c.status === "UPCOMING"
                            ? `Starts in ${daysRemaining(c.startDate)} days`
                            : days < 0
                              ? "Expired"
                              : `${days} days remaining`}
                      </span>
                    </div>
                    <div className="coverage-track">
                      <span
                        style={{
                          width: `${c.status === "UNKNOWN" || c.status === "UPCOMING" || !Number.isFinite(days / total) ? 0 : Math.max(0, Math.min(100, (days / total) * 100))}%`,
                        }}
                        className={c.status.toLowerCase()}
                      />
                    </div>
                    <div className="coverage-dates">
                      <span>
                        {coverageBasisLabel(c)} · {dateLabel(c.startDate)}
                      </span>
                      <span>
                        {c.durationMonths} months ·{" "}
                        {c.isEstimate ? "Estimated end" : "Ends"}{" "}
                        {dateLabel(c.endDate)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="trust-note">
              <ShieldCheck size={15} /> Warranty dates are estimated from your
              purchase date—verify exact terms with brand support.
            </p>
          </section>
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>
                  <FileText size={20} /> Your documents
                </h2>
                <p>No squinting. No searching through drawers.</p>
              </div>
            </div>
            <div className="documents-grid">
              {[
                {
                  title: "Invoice / bill",
                  url: item.invoiceImageUrl,
                  Icon: FileText,
                },
                {
                  title: "Serial sticker",
                  url: item.serialStickerImageUrl,
                  Icon: ScanLine,
                },
                {
                  title: "Appliance photo",
                  url: item.productImageUrl,
                  Icon: Image,
                },
              ].map(({ title, url, Icon }) => (
                <button
                  key={title}
                  className="document-card"
                  onClick={() => {
                    if (url) {
                      setZoom(1);
                      setDoc({ title, url });
                    } else setEdit(true);
                  }}
                >
                  <Icon size={27} />
                  <strong>{title}</strong>
                  <small>{url ? "Open & zoom ↗" : "Add document +"}</small>
                </button>
              ))}
            </div>
          </section>
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>
                  <Wrench size={20} /> Service & care history
                </h2>
                <p>
                  {item.services.length} visits ·{" "}
                  {money(
                    item.services.reduce((s, l) => s + l.cost, 0),
                    item.currency,
                  )}{" "}
                  recorded spend
                </p>
              </div>
              <button
                className="button secondary"
                onClick={() => setService(true)}
              >
                <Plus size={15} /> Log a visit
              </button>
            </div>
            {item.services.length ? (
              item.services.map((s) => (
                <div className="service-entry" key={s.id}>
                  <div className="service-date">
                    <strong>{new Date(s.serviceDate).getUTCDate()}</strong>
                    <small>
                      {new Date(s.serviceDate).toLocaleDateString("en", {
                        month: "short",
                        timeZone: "UTC",
                      })}
                    </small>
                  </div>
                  <div>
                    <span className="eyebrow">
                      {s.serviceType.replaceAll("_", " ")}
                    </span>
                    <h3>{s.technicianOrVendor}</h3>
                    <p>{s.notes}</p>
                    <small>
                      {dateLabel(s.serviceDate)}
                      {s.nextServiceDate &&
                        ` · Next visit: ${dateLabel(s.nextServiceDate)}`}
                    </small>
                    {s.receiptImageUrl && (
                      <button
                        className="text-button"
                        onClick={() =>
                          setDoc({
                            title: "Service receipt",
                            url: s.receiptImageUrl!,
                          })
                        }
                      >
                        View receipt ↗
                      </button>
                    )}
                  </div>
                  <strong>{money(s.cost, item.currency)}</strong>
                </div>
              ))
            ) : (
              <div className="empty-state compact">
                <Wrench size={28} />
                <h3>A fresh start.</h3>
                <p>Log repairs, filter changes and AMC visits here.</p>
              </div>
            )}
          </section>
          {item.notes && (
            <section className="panel">
              <h2>Notes worth keeping</h2>
              <p className="notes-text">{item.notes}</p>
            </section>
          )}
        </div>
        <aside className="detail-aside">
          <section className="panel support-card" id="support">
            <span className="support-icon">
              <Phone size={24} />
            </span>
            <h2>A little help from {item.brand}.</h2>
            <p>Your official support details, without the search.</p>
            {item.brandSupportPhone && (
              <a
                className="button primary"
                href={`tel:${item.brandSupportPhone.replace(/[^+\d]/g, "")}`}
              >
                <Phone size={16} />
                {item.brandSupportPhone}
              </a>
            )}
            {item.brandSupportUrl && (
              <a
                className="button secondary"
                href={item.brandSupportUrl}
                target="_blank"
                rel="noreferrer"
              >
                Visit service portal <ExternalLink size={15} />
              </a>
            )}
            {item.brandSupportEmail && (
              <a
                className="text-button"
                href={`mailto:${item.brandSupportEmail}`}
              >
                <Mail size={15} /> Email support
              </a>
            )}
            <div className="support-divider" />
            <h3>Skip the back-and-forth.</h3>
            <p>
              Copy your model, serial number and purchase details into a support
              chat.
            </p>
            <CopyButton text={snippet} label="Copy claim details" />
            <p className="small muted">
              You can update support contacts in Edit details.
            </p>
          </section>
          <section className="claim-tip">
            <FileText size={28} />
            <h3>One file. Everything they need.</h3>
            <p>
              Your claim packet brings together your receipts, serial label,
              coverage and repair history.
            </p>
            <button className="text-button" onClick={pdf}>
              Download claim packet <Download size={14} />
            </button>
          </section>
          <button
            className="text-button danger"
            onClick={() => setConfirm(true)}
          >
            <Trash2 size={14} /> Remove appliance
          </button>
        </aside>
      </div>
      <ApplianceEditor open={edit} onClose={() => setEdit(false)} item={item} />
      <Upgrade open={upgrade} onClose={() => setUpgrade(false)} />
      <Modal
        open={!!doc}
        onClose={() => setDoc(null)}
        title={doc?.title || "Document"}
        description="Zoom in to check fine print and serial-number digits."
        wide
      >
        {doc && (
          <>
            <div className="viewer-toolbar">
              <button
                className="button secondary"
                onClick={() => setZoom((v) => Math.max(0.5, v - 0.25))}
              >
                <ZoomOut size={16} /> Zoom out
              </button>
              <span>{Math.round(zoom * 100)}%</span>
              <button
                className="button secondary"
                onClick={() => setZoom((v) => Math.min(4, v + 0.25))}
              >
                <ZoomIn size={16} /> Zoom in
              </button>
              <a
                className="text-button"
                href={doc.url}
                target="_blank"
                rel="noreferrer"
              >
                Open original ↗
              </a>
            </div>
            <div className="document-viewer">
              <object
                data={doc.url}
                style={{ width: `${zoom * 100}%`, minHeight: 650 }}
                aria-label={doc.title}
              >
                <a href={doc.url}>Open document</a>
              </object>
            </div>
          </>
        )}
      </Modal>
      <Modal
        open={service}
        onClose={() => setService(false)}
        title="Log a little care"
        description="Keep the service details and receipt together."
      >
        <form className="editor-form" onSubmit={saveService}>
          <div className="form-grid">
            <label className="field">
              Service date
              <input
                type="date"
                name="serviceDate"
                required
                defaultValue={new Date().toISOString().slice(0, 10)}
              />
            </label>
            <label className="field">
              Visit type
              <select name="serviceType">
                {[
                  "REPAIR",
                  "ROUTINE_SERVICE",
                  "AMC_RENEWAL",
                  "INSTALLATION",
                ].map((t) => (
                  <option key={t} value={t}>
                    {t.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Technician / vendor
              <input name="technicianOrVendor" required />
            </label>
            <label className="field">
              Cost ({item.currency})
              <input
                name="cost"
                type="number"
                min="0"
                step="0.01"
                required
                defaultValue="0"
              />
            </label>
            <label className="field">
              Next service / AMC date
              <input name="nextServiceDate" type="date" />
            </label>
          </div>
          <label className="field">
            Notes
            <textarea name="notes" rows={3} />
          </label>
          <UploadSlot
            kind="receipt"
            label="Service receipt"
            value={receipt}
            onChange={setReceipt}
          />
          {error && (
            <p role="alert" className="error-message">
              {error}
            </p>
          )}
          <div className="form-actions">
            <button className="button primary" disabled={busy}>
              {busy ? <Spinner /> : <Plus size={16} />} Save service visit
            </button>
          </div>
        </form>
      </Modal>
      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Remove this appliance?"
        description="The appliance, coverage and service history will be removed from your household."
      >
        <div className="editor-form">
          <p>
            This cannot be undone. Download your claim packet first if you need
            a copy.
          </p>
          <div className="form-actions">
            <button
              className="button secondary"
              onClick={() => setConfirm(false)}
            >
              Keep appliance
            </button>
            <button
              className="button danger-button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await api(`/api/appliances/${item.id}`, undefined, "DELETE");
                  window.location.assign("/");
                } catch (e) {
                  setError((e as Error).message);
                  setConfirm(false);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Remove appliance
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
