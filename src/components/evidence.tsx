"use client";
import { extractionEvidence } from "@/lib/evidence";
const labels: Record<string, string> = {
  brand: "Brand",
  category: "Product category",
  modelNumber: "Model number",
  serialNumber: "Serial number",
  purchaseDate: "Purchase date",
  purchasePrice: "Purchase price",
  retailerName: "Retailer",
  coverages: "Warranty terms",
};
export function EvidenceView({
  raw,
  fallbackSources = [],
}: {
  raw: unknown;
  fallbackSources?: string[];
}) {
  const evidence = extractionEvidence(raw);
  const data =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const sources = Array.isArray(data.sourceUrls)
    ? data.sourceUrls
    : fallbackSources;
  return (
    <details className="support-edit">
      <summary>Extraction evidence</summary>
      <p className="small muted">
        AI-transcribed quotes are review aids, not proof. Compare each quote
        with the original document before confirming a field.
      </p>
      {!evidence.length && (
        <p>
          No field-level source quotes were recorded for this extraction. Open
          the original documents or extract again to collect evidence.
        </p>
      )}
      {evidence.map((entry, index) => {
        const url = sources[entry.documentIndex - 1];
        const safe =
          typeof url === "string" &&
          /^\/(api\/files\/[a-f0-9-]+|samples\/[a-z0-9-]+\.(svg|png|pdf))$/.test(
            url,
          );
        return (
          <div className="notice" key={index}>
            <strong>{labels[entry.field]}</strong>
            <blockquote
              style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
            >
              {entry.quote}
            </blockquote>
            {safe ? (
              <a href={url} target="_blank" rel="noopener noreferrer">
                Open source document {entry.documentIndex}
                {entry.page ? `, page ${entry.page}` : ""}
              </a>
            ) : (
              <span>Original source not available</span>
            )}
          </div>
        );
      })}
    </details>
  );
}
