"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { X, Copy, Check, LoaderCircle } from "lucide-react";
import { useState } from "react";
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(value) => !value && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-overlay" />
        <Dialog.Content className={`modal ${wide ? "wide" : ""}`}>
          <div className="modal-head">
            <div>
              <Dialog.Title>{title}</Dialog.Title>
              <Dialog.Description>
                {description || "Manage your household vault."}
              </Dialog.Description>
            </div>
            <Dialog.Close className="icon-button" aria-label="Close">
              <X size={20} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function CopyButton({
  text,
  label = "Copy",
  compact = false,
}: {
  text: string;
  label?: string;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false),
    [error, setError] = useState(false);
  return (
    <button
      type="button"
      className={compact ? "icon-button copy" : "button secondary"}
      aria-label={copied ? "Copied" : label}
      title={error ? "Clipboard unavailable; select and copy the text." : label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          setError(true);
        }
      }}
    >
      {copied ? <Check size={15} /> : <Copy size={15} />}{" "}
      {!compact && (copied ? "Copied!" : error ? "Select text to copy" : label)}
    </button>
  );
}
export function Spinner() {
  return <LoaderCircle size={18} className="spin" />;
}
export async function api(url: string, body?: unknown, method = "POST") {
  const response = await fetch(url, {
    method,
    headers:
      body instanceof FormData
        ? undefined
        : { "Content-Type": "application/json" },
    body:
      body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}
export function Upgrade({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="More peace of mind. Meet Pro."
      description="A little extra protection for everything you call home."
    >
      <div className="upgrade-body">
        <div className="pro-emblem">✦</div>
        <h3>One vault. The whole household.</h3>
        <ul>
          <li>Unlimited appliances and documents</li>
          <li>Share your vault with family</li>
          <li>Download complete PDF claim packets</li>
          <li>Forward invoices straight to your vault</li>
        </ul>
        <a href="/settings" className="button primary">
          Explore your plan →
        </a>
        <p className="muted small">
          Evaluating VaultKeep? Enable Demo Pro in Settings. Live billing is not
          enabled.
        </p>
      </div>
    </Modal>
  );
}
