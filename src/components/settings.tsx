"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Users,
  Mail,
  Check,
  ArrowRight,
  Crown,
} from "lucide-react";
import { api, CopyButton, Spinner, Upgrade } from "./ui";
export type SettingsProps = {
  name: string;
  email: string;
  household: string;
  plan: string;
  role: string;
  invite: string;
  alias: string;
  demo: boolean;
  people: { name: string; email: string; role: string }[];
  initialInvite?: string;
  householdPage?: boolean;
};
export function SettingsPanel(props: SettingsProps) {
  const router = useRouter(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [upgrade, setUpgrade] = useState(false);
  async function action(action: string, value?: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api("/api/household", { action, value });
      setNotice("Your changes are saved.");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section className="page-heading">
        <div>
          <div className="eyebrow">
            {props.householdPage ? "BETTER, TOGETHER" : "MAKE YOURSELF AT HOME"}
          </div>
          <h1>
            {props.householdPage
              ? "A shared home. A shared vault."
              : "The little things, your way."}
          </h1>
          <p>
            {props.householdPage
              ? "Keep everyone in the loop, wherever the paperwork lives."
              : "Manage your household, plan and personal vault address."}
          </p>
        </div>
      </section>
      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      <div className="settings-grid">
        <div>
          <section className="panel">
            <h2>
              <Users size={20} /> Your household
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                action(
                  "rename",
                  String(new FormData(e.currentTarget).get("name")),
                );
              }}
            >
              <label className="field">
                Household name
                <input
                  name="name"
                  defaultValue={props.household}
                  required
                  maxLength={100}
                  disabled={props.role !== "OWNER"}
                />
              </label>
              {props.role === "OWNER" && (
                <button className="button secondary" disabled={busy}>
                  Save household name
                </button>
              )}
            </form>
            <div className="member-list">
              {props.people.map((p) => (
                <div className="member-row" key={p.email}>
                  <span className="avatar">{p.name[0]}</span>
                  <div>
                    <strong>{p.name}</strong>
                    <small>{p.email}</small>
                  </div>
                  <span className="badge mint">{p.role}</span>
                </div>
              ))}
            </div>
            <h3>A home is better shared.</h3>
            <p className="muted">
              Invite a partner or family member. They can add appliances, find
              documents and log service visits.
            </p>
            {props.plan === "PRO" ? (
              <div className="invite-box">
                <label className="field">
                  Household invite code
                  <input readOnly value={props.invite} />
                </label>
                <div className="action-row">
                  <CopyButton text={props.invite} label="Copy code" />
                  <CopyButton
                    text={`${typeof window !== "undefined" ? window.location.origin : ""}/household?invite=${props.invite}`}
                    label="Copy invite link"
                  />
                  {props.role === "OWNER" && (
                    <button
                      className="text-button"
                      disabled={busy}
                      onClick={() => action("invite")}
                    >
                      Rotate code
                    </button>
                  )}
                </div>
                <p className="small muted">
                  Anyone with this code can join while your household is on Pro.
                  Rotating it invalidates previous invitations.
                </p>
              </div>
            ) : (
              <button
                className="button secondary"
                onClick={() => setUpgrade(true)}
              >
                Unlock household sharing <Crown size={16} />
              </button>
            )}
          </section>
          <section className="panel">
            <h2>Have a household invitation?</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                action(
                  "join",
                  String(new FormData(e.currentTarget).get("code")).trim(),
                );
              }}
            >
              <label className="field">
                Invite code
                <input
                  name="code"
                  required
                  defaultValue={props.initialInvite || ""}
                />
              </label>
              <button className="button primary" disabled={busy}>
                {busy ? <Spinner /> : <Users size={16} />} Join household
              </button>
            </form>
          </section>
        </div>
        <div>
          <section className="panel plan-panel">
            <div className="eyebrow">YOUR PLAN</div>
            <h2>
              VaultKeep {props.plan === "PRO" ? "Pro" : "Free"}{" "}
              <span className="pro-emblem small">✦</span>
            </h2>
            <p>
              {props.plan === "PRO"
                ? "More room. More people. More peace of mind."
                : "Everything you need to start keeping things safe."}
            </p>
            <ul className="plan-features">
              <li>
                <Check size={16} />
                {props.plan === "PRO"
                  ? "Unlimited appliances"
                  : "Up to 12 appliances"}
              </li>
              <li>
                <Check size={16} />
                Secure documents & service history
              </li>
              <li>
                <Check size={16} />
                Component warranty reminders
              </li>
              <li className={props.plan === "FREE" ? "muted" : ""}>
                <Check size={16} />
                Shared household, claim packets & forwarding{" "}
                {props.plan === "FREE" ? "(Pro)" : ""}
              </li>
            </ul>
            {props.demo ? (
              <button
                className="button primary full"
                disabled={busy}
                onClick={() => action("plan")}
              >
                {busy ? <Spinner /> : <Crown size={16} />}{" "}
                {props.plan === "PRO"
                  ? "Switch demo to Free"
                  : "Toggle Demo Pro Plan"}
              </button>
            ) : (
              <p className="notice">
                Live billing is not enabled. Your current plan remains active;
                no payment is collected.
              </p>
            )}
            <p className="small muted">
              Demo plan changes are available only in the demo account on a
              demo-enabled deployment.
            </p>
          </section>
          <section className="panel">
            <h2>
              <Mail size={20} /> Straight from your inbox
            </h2>
            <p className="muted">
              Forwarded receipts arrive as pending review, ready for you to
              check.
            </p>
            {props.plan === "PRO" ? (
              <>
                <label className="field">
                  Your personal vault alias
                  <input readOnly value={props.alias} />
                </label>
                <CopyButton text={props.alias} label="Copy vault address" />
                <p className="small muted">
                  Receiving mail requires your administrator to connect a mail
                  provider to the inbound webhook. This alias alone is not a
                  live mailbox.
                </p>
              </>
            ) : (
              <button
                className="button secondary"
                onClick={() => setUpgrade(true)}
              >
                Explore Pro forwarding <ArrowRight size={16} />
              </button>
            )}
          </section>
          <section className="panel">
            <h2>
              <ShieldCheck size={20} /> Your account
            </h2>
            <p>
              <strong>{props.name}</strong>
              <br />
              <span className="muted">{props.email}</span>
            </p>
            <p className="small muted">
              Files stay private to your household. Offline mode never caches
              your invoices or personal data.
            </p>
          </section>
        </div>
      </div>
      <Upgrade open={upgrade} onClose={() => setUpgrade(false)} />
    </>
  );
}
