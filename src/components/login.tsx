"use client";
import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import {
  ShieldCheck,
  ArrowRight,
  FileText,
  ScanLine,
  Users,
  Sparkles,
} from "lucide-react";
import { api, Spinner } from "./ui";
export function Login({ demo, token }: { demo: boolean; token?: string }) {
  const [mode, setMode] = useState<"login" | "register" | "magic">("login"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  async function login(values: Record<string, string>) {
    setBusy(true);
    setError("");
    try {
      const result = await signIn("credentials", {
        ...values,
        redirect: false,
        callbackUrl: "/",
      });
      if (result?.error)
        throw new Error(
          "Sign-in failed. Check your details or request a new link.",
        );
      window.location.assign("/");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
    setBusy(true);
    setError("");
    try {
      if (mode === "magic") {
        const result = await api("/api/account", { ...data, action: "magic" });
        setMessage(result.message);
        setBusy(false);
        return;
      }
      if (mode === "register")
        await api("/api/account", { ...data, action: "register" });
      await login(data);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <div className="login-page">
      <section className="login-story">
        <Link href="/" className="logo">
          <span>
            <ShieldCheck size={26} />
          </span>
          VaultKeep.
        </Link>
        <div className="login-story-main">
          <span className="eyebrow">A LITTLE CARE, KEPT SAFE</span>
          <h1>
            For the things
            <br />
            that make
            <br />a home.
          </h1>
          <p>
            Your receipts, warranties and serial numbers.
            <br />
            One thoughtful place to keep them all.
          </p>
          <div className="login-art">
            <div className="login-paper">
              <FileText size={62} strokeWidth={1} />
              <span>
                Everything you need.
                <br />
                Right when you need it.
              </span>
              <ShieldCheck size={38} />
            </div>
          </div>
        </div>
        <div className="login-features">
          <span>
            <ScanLine size={18} /> Capture once
          </span>
          <span>
            <ShieldCheck size={18} /> Stay protected
          </span>
          <span>
            <Users size={18} /> Care together
          </span>
        </div>
      </section>
      <section className="login-form-side">
        <span className="login-top-note">
          LESS PAPERWORK. MORE PEACE OF MIND.
        </span>
        <div className="login-box">
          <span className="welcome-icon">
            <ShieldCheck size={29} />
          </span>
          <h2>
            {token
              ? "Your vault is one click away."
              : mode === "register"
                ? "Make yourself at home."
                : mode === "magic"
                  ? "A link, and you’re home."
                  : "Welcome to your vault."}
          </h2>
          <p>
            {mode === "register"
              ? "Create your account. Start protecting what matters."
              : mode === "magic"
                ? "We’ll email you a secure, one-time sign-in link."
                : "A safe place for everything you’d rather not lose."}
          </p>
          {token ? (
            <button
              className="button primary full"
              disabled={busy}
              onClick={() => login({ token })}
            >
              {busy ? <Spinner /> : <ShieldCheck size={18} />} Confirm secure
              sign-in
            </button>
          ) : (
            <>
              <form onSubmit={submit}>
                {mode === "register" && (
                  <label className="field">
                    Your name
                    <input
                      name="name"
                      autoComplete="name"
                      required
                      minLength={2}
                    />
                  </label>
                )}
                <label className="field">
                  Email address
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                  />
                </label>
                {mode !== "magic" && (
                  <label className="field">
                    Password
                    <input
                      type="password"
                      name="password"
                      autoComplete={
                        mode === "register"
                          ? "new-password"
                          : "current-password"
                      }
                      required
                      minLength={mode === "register" ? 12 : 1}
                      placeholder={
                        mode === "register"
                          ? "At least 12 characters"
                          : "Your password"
                      }
                    />
                  </label>
                )}
                <button className="button primary full" disabled={busy}>
                  {busy ? <Spinner /> : null}
                  {mode === "register"
                    ? "Create my vault"
                    : mode === "magic"
                      ? "Send sign-in link"
                      : "Open my vault"}
                  <ArrowRight size={17} />
                </button>
              </form>
              <div className="login-links">
                <button
                  onClick={() => {
                    setMode(mode === "magic" ? "login" : "magic");
                    setError("");
                    setMessage("");
                  }}
                >
                  {mode === "magic"
                    ? "Use a password"
                    : "Sign in with an email link"}
                </button>
                <button
                  onClick={() => {
                    setMode(mode === "register" ? "login" : "register");
                    setError("");
                    setMessage("");
                  }}
                >
                  {mode === "register"
                    ? "Already have an account?"
                    : "Create an account"}
                </button>
              </div>
              {demo && (
                <>
                  <div className="divider">
                    <span>OR TAKE A LOOK AROUND</span>
                  </div>
                  <button
                    className="button demo-button full"
                    disabled={busy}
                    onClick={() => login({ demo: "true" })}
                  >
                    <Sparkles size={18} /> Explore the demo vault{" "}
                    <ArrowRight size={17} />
                  </button>
                  <p className="demo-caption">
                    Six appliances. A home full of possibilities.
                    <br />
                    No sign-up needed.
                  </p>
                </>
              )}
            </>
          )}
          {error && (
            <p role="alert" className="error-message">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="notice">
              {message}
            </p>
          )}
        </div>
        <p className="login-bottom">
          <ShieldCheck size={14} /> Your documents are private to your
          household.
        </p>
      </section>
    </div>
  );
}
