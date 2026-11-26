"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useEffect, useState } from "react";
import {
  ShieldCheck,
  LayoutDashboard,
  Package,
  Users,
  Settings,
  Bell,
  ChevronDown,
  ArrowUpRight,
  LogOut,
  Menu,
  X,
  Check,
} from "lucide-react";
import { Upgrade, api } from "./ui";
export function Shell({
  children,
  name,
  household,
  plan,
  unread,
  count,
  memberships,
}: {
  children: React.ReactNode;
  name: string;
  household: string;
  plan: string;
  unread: number;
  count: number;
  memberships: { id: string; name: string }[];
}) {
  const path = usePathname(),
    router = useRouter(),
    [menu, setMenu] = useState(false),
    [upgrade, setUpgrade] = useState(false);
  useEffect(() => {
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(console.error);
  }, []);
  const nav = [
    { href: "/", label: "Overview", icon: LayoutDashboard },
    { href: "/appliances", label: "My appliances", icon: Package },
    { href: "/notifications", label: "Reminders", icon: Bell },
    { href: "/household", label: "Household", icon: Users },
  ];
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      {menu && (
        <button
          aria-label="Close navigation"
          className="sidebar-backdrop"
          onClick={() => setMenu(false)}
        />
      )}
      <aside className={`sidebar ${menu ? "open" : ""}`}>
        <Link href="/" className="logo">
          <span>
            <ShieldCheck size={24} />
          </span>
          VaultKeep<span className="logo-dot">.</span>
        </Link>
        <button
          className="mobile-close icon-button"
          onClick={() => setMenu(false)}
          aria-label="Close menu"
        >
          <X />
        </button>
        <div className="home-picker">
          <span className="home-icon">⌂</span>
          <div>
            <small>YOUR HOUSEHOLD</small>
            <strong>{household}</strong>
          </div>
          <ChevronDown size={15} />
          {memberships.length > 1 && (
            <select
              aria-label="Switch household"
              value={household}
              onChange={async (e) => {
                const m = memberships.find((m) => m.name === e.target.value);
                if (m) {
                  await api("/api/household", {
                    action: "switch",
                    value: m.id,
                  });
                  router.refresh();
                }
              }}
            >
              {memberships.map((m) => (
                <option key={m.id}>{m.name}</option>
              ))}
            </select>
          )}
        </div>
        <p className="nav-label">WORKSPACE</p>
        <nav>
          {nav.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMenu(false)}
              className={`nav-link ${(href === "/" ? path === "/" : path.startsWith(href)) ? "active" : ""}`}
            >
              <Icon size={19} />
              {label}
              {href === "/appliances" && (
                <span className="nav-count">{count}</span>
              )}
              {href === "/notifications" && unread > 0 && (
                <span className="nav-dot" />
              )}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <span className="little-star">✦</span>
            <strong>
              {plan === "PRO"
                ? "A home, fully covered."
                : "Make room for more."}
            </strong>
            <p>
              {plan === "PRO"
                ? "Your Pro household has unlimited space and shared peace of mind."
                : "Unlimited appliances. Shared with the people you call home."}
            </p>
            <button onClick={() => setUpgrade(true)}>
              VaultKeep Pro <ArrowUpRight size={16} />
            </button>
          </div>
          <Link
            className={`nav-link ${path === "/settings" ? "active" : ""}`}
            href="/settings"
            onClick={() => setMenu(false)}
          >
            <Settings size={19} />
            Settings
          </Link>
          <div className="profile">
            <span className="avatar">
              {name
                .split(" ")
                .map((n) => n[0])
                .slice(0, 2)
                .join("")}
            </span>
            <div>
              <strong>{name}</strong>
              <small>
                {plan === "PRO" ? "Pro plan" : "Personal · Free plan"}
              </small>
            </div>
            <button
              className="icon-button"
              aria-label="Sign out"
              onClick={() => signOut({ callbackUrl: "/login" })}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="top-left">
            <button
              className="icon-button mobile-menu"
              aria-label="Open navigation"
              onClick={() => setMenu(true)}
            >
              <Menu />
            </button>
            <span className="breadcrumb">
              My workspace <span>/</span>{" "}
              <strong>
                {path === "/settings"
                  ? "Settings"
                  : path === "/household"
                    ? "Household"
                    : path === "/notifications"
                      ? "Reminders"
                      : path.startsWith("/appliances")
                        ? "Appliances"
                        : "Overview"}
              </strong>
            </span>
          </div>
          <div className="top-actions">
            <span className="safe-note">
              <span />
              <Check size={13} /> Your home, in good hands
            </span>
            <Link
              href="/notifications"
              className="notification-button"
              aria-label={`${unread} unread reminders`}
            >
              <Bell size={20} />
              {unread > 0 && <i />}
            </Link>
            <span className="avatar small-avatar">{name[0]}</span>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="footer">
          <span>
            <ShieldCheck size={14} /> A little care, kept safe.
          </span>
          <span>Made for the things that make a home.</span>
        </footer>
      </div>
      <Upgrade open={upgrade} onClose={() => setUpgrade(false)} />
    </div>
  );
}
