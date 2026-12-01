"use client";
import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Plus,
  Search,
  SlidersHorizontal,
  ArrowUpRight,
  ArrowRight,
  Clock3,
  IndianRupee,
  Package,
  Mail,
  Grid2X2,
  List,
  MapPin,
  ShieldAlert,
} from "lucide-react";
import type { Appliance } from "@/lib/vault";
import { daysRemaining, money } from "@/lib/warranty";
import { CopyButton, Upgrade } from "./ui";
import { ApplianceEditor } from "./editor";
export function Dashboard({
  items,
  name,
  plan,
  all = false,
}: {
  items: Appliance[];
  name: string;
  plan: string;
  all?: boolean;
}) {
  const ready = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [query, setQuery] = useState(""),
    [room, setRoom] = useState("All rooms"),
    [status, setStatus] = useState("all"),
    [add, setAdd] = useState(false),
    [upgrade, setUpgrade] = useState(false),
    [list, setList] = useState(false);
  const rooms = ["All rooms", ...new Set(items.map((a) => a.roomLocation))];
  const cs = items.flatMap((a) =>
    a.reviewStatus === "VERIFIED" ? a.coverages : [],
  );
  const active = cs.filter(
      (c) => c.status === "ACTIVE" || c.status === "EXPIRING_SOON",
    ).length,
    expiring = cs.filter((c) => c.status === "EXPIRING_SOON").length,
    expired = cs.filter((c) => c.status === "EXPIRED").length;
  const totals = items
    .filter(
      (a) =>
        a.reviewStatus === "VERIFIED" &&
        a.coverages.some(
          (c) => c.status === "ACTIVE" || c.status === "EXPIRING_SOON",
        ),
    )
    .reduce<Record<string, number>>(
      (r, a) => ((r[a.currency] = (r[a.currency] || 0) + a.purchasePrice), r),
      {},
    );
  const filtered = useMemo(
    () =>
      items.filter(
        (a) =>
          `${a.name} ${a.brand} ${a.serialNumber} ${a.modelNumber}`
            .toLowerCase()
            .includes(query.toLowerCase()) &&
          (room === "All rooms" || a.roomLocation === room) &&
          (status === "all" ||
            (status === "PENDING_REVIEW" && a.reviewStatus === status) ||
            a.coverages.some((c) => c.status === status)),
      ),
    [items, query, room, status],
  );
  const soon = items
    .flatMap((a) =>
      a.reviewStatus === "VERIFIED"
        ? a.coverages
            .filter((c) => c.status === "EXPIRING_SOON")
            .map((c) => ({ a, c }))
        : [],
    )
    .sort((a, b) => a.c.endDate.localeCompare(b.c.endDate));
  return (
    <div data-ready={ready}>
      <section className="page-heading">
        <div>
          <div className="eyebrow">A LITTLE LESS TO WORRY ABOUT</div>
          <h1>
            {all
              ? "Your appliances. All together."
              : `Welcome home, ${name.split(" ")[0]}.`}
            <span className="heading-dot">.</span>
          </h1>
          <p>
            {all
              ? "Every receipt, serial number and warranty, right where you need it."
              : "The things you rely on, with everything you need to care for them."}
          </p>
        </div>
        <button
          className="button primary"
          onClick={() =>
            plan === "FREE" && items.length >= 12
              ? setUpgrade(true)
              : setAdd(true)
          }
        >
          <Plus size={18} /> Add appliance
        </button>
      </section>
      {!all && (
        <>
          <div className="overview-grid">
            <div className="hero-panel">
              <div className="hero-copy">
                <span className="hero-kicker">
                  <ShieldCheck size={16} /> YOUR HOME, SAFELY STORED
                </span>
                <h2>
                  Keep the memories.
                  <br />
                  We’ll keep the paperwork.
                </h2>
                <p>
                  Receipts, warranties and those tiny serial numbers. <br />
                  One secure place. Ready when you need them.
                </p>
                <button onClick={() => setAdd(true)}>
                  Protect another appliance <ArrowRight size={17} />
                </button>
              </div>
              <div className="vault-art" aria-hidden="true">
                <div className="orbit orbit-one" />
                <div className="orbit orbit-two" />
                <div className="art-leaf leaf-one" />
                <div className="art-leaf leaf-two" />
                <div className="receipt-art">
                  <div className="receipt-top" />
                  <div className="receipt-line" />
                  <div className="receipt-line short" />
                  <div className="receipt-total" />
                  <div className="receipt-bars" />
                </div>
                <div className="shield-art">
                  <ShieldCheck size={86} strokeWidth={1.4} />
                </div>
                <div className="art-check">
                  <ShieldCheck size={17} /> All in one place
                </div>
                <span className="art-spark one">✦</span>
                <span className="art-spark two">✧</span>
              </div>
            </div>
            <div className="attention-panel">
              <span className="eyebrow">
                <span className="amber-dot" /> A LITTLE HEADS-UP
              </span>
              <h3>
                {soon.length
                  ? "A warranty is ending soon."
                  : "You’re all caught up."}
              </h3>
              <p>
                {soon.length
                  ? "A quick check today. Peace of mind tomorrow."
                  : "Your upcoming warranty reminders will appear here."}
              </p>
              {soon[0] ? (
                <Link
                  href={`/appliances/${soon[0].a.id}`}
                  className="attention-item"
                >
                  <span className="attention-icon">
                    <Clock3 size={23} />
                  </span>
                  <div>
                    <strong>
                      {soon[0].a.brand}{" "}
                      {soon[0].a.category === "AC"
                        ? "Split AC"
                        : soon[0].a.name}
                    </strong>
                    <small>{soon[0].c.componentName}</small>
                  </div>
                  <span className="badge amber">
                    {daysRemaining(soon[0].c.endDate)} days left
                  </span>
                </Link>
              ) : (
                <div className="attention-item">
                  <ShieldCheck size={30} />
                  <span>Nothing needs your attention.</span>
                </div>
              )}
              <button
                className="text-button"
                onClick={() => setStatus("EXPIRING_SOON")}
              >
                Review expiring warranties <ArrowRight size={15} />
              </button>
            </div>
          </div>
          <section className="stats-grid" aria-label="Vault summary">
            <div className="stat-card">
              <div className="stat-label">
                Total protected value{" "}
                <span className="stat-icon green">
                  <IndianRupee size={17} />
                </span>
              </div>
              <strong className="value-money">
                {Object.keys(totals).length
                  ? Object.entries(totals).map(([currency, total]) => (
                      <span key={currency}>{money(total, currency)}</span>
                    ))
                  : money(0)}
              </strong>
              <small>
                Across{" "}
                {
                  items.filter(
                    (a) =>
                      a.coverages.some(
                        (c) =>
                          c.status === "ACTIVE" || c.status === "EXPIRING_SOON",
                      ) && a.reviewStatus === "VERIFIED",
                  ).length
                }{" "}
                protected appliances
              </small>
            </div>
            <button className="stat-card" onClick={() => setStatus("ACTIVE")}>
              <div className="stat-label">
                Active warranties{" "}
                <span className="stat-icon green">
                  <ShieldCheck size={17} />
                </span>
              </div>
              <strong>{active.toString().padStart(2, "0")}</strong>
              <small>
                <span className="tiny-dot green-dot" /> A little peace of mind
              </small>
            </button>
            <button
              className="stat-card"
              onClick={() => setStatus("EXPIRING_SOON")}
            >
              <div className="stat-label">
                Expiring in 30 days{" "}
                <span className="stat-icon gold">
                  <Clock3 size={17} />
                </span>
              </div>
              <strong>{expiring.toString().padStart(2, "0")}</strong>
              <small>
                <span className="tiny-dot amber-dot" />{" "}
                {expiring ? "Worth a quick look" : "Nothing to action"}
              </small>
            </button>
            <button className="stat-card" onClick={() => setStatus("EXPIRED")}>
              <div className="stat-label">
                Expired warranties{" "}
                <span className="stat-icon gray">
                  <ShieldAlert size={17} />
                </span>
              </div>
              <strong>{expired.toString().padStart(2, "0")}</strong>
              <small>Your documents stay safe</small>
            </button>
          </section>
        </>
      )}
      <section className="appliances-section">
        <div className="section-heading">
          <div>
            <h2>
              Your appliances <span>{items.length}</span>
            </h2>
            <p>A home for everything that makes your home work.</p>
          </div>
          <div className="view-toggle">
            <button
              className={!list ? "selected" : ""}
              aria-label="Grid view"
              aria-pressed={!list}
              onClick={() => setList(false)}
            >
              <Grid2X2 size={17} />
            </button>
            <button
              className={list ? "selected" : ""}
              aria-label="List view"
              aria-pressed={list}
              onClick={() => setList(true)}
            >
              <List size={18} />
            </button>
          </div>
        </div>
        <div className="filters">
          <div className="search-input">
            <Search size={18} />
            <input
              aria-label="Search appliances"
              placeholder="Search name, brand or serial number..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button aria-label="Clear search" onClick={() => setQuery("")}>
                ×
              </button>
            )}
          </div>
          <div className="filter-select">
            <SlidersHorizontal size={15} />
            <select
              aria-label="Warranty status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="EXPIRING_SOON">Expiring soon</option>
              <option value="EXPIRED">Expired</option>
              <option value="UPCOMING">Starts later</option>
              <option value="UNKNOWN">Unverified coverage</option>
              <option value="PENDING_REVIEW">Pending review</option>
            </select>
          </div>
        </div>
        <div className="room-tabs" aria-label="Filter by room">
          {rooms.map((r) => (
            <button
              key={r}
              className={r === room ? "selected" : ""}
              onClick={() => setRoom(r)}
            >
              {r}
              {r === "All rooms" && <span>{items.length}</span>}
            </button>
          ))}
        </div>
        <div className={`appliance-grid ${list ? "list-view" : ""}`}>
          {filtered.map((item) => {
            const nearest = [...item.coverages]
              .filter(
                (c) => c.status === "ACTIVE" || c.status === "EXPIRING_SOON",
              )
              .sort((a, b) => a.endDate.localeCompare(b.endDate))[0];
            const urgent = item.coverages.some(
              (c) => c.status === "EXPIRING_SOON",
            );
            return (
              <article className="appliance-card" key={item.id}>
                <Link
                  href={`/appliances/${item.id}`}
                  className={`product-scene scene-${item.category.toLowerCase()}`}
                >
                  <span className="room-badge">
                    <MapPin size={11} />
                    {item.roomLocation}
                  </span>
                  {item.productImageUrl ? (
                    <img src={item.productImageUrl} alt={item.name} />
                  ) : (
                    <Package size={85} strokeWidth={1} />
                  )}
                  <span className="scene-arrow">
                    <ArrowUpRight size={17} />
                  </span>
                </Link>
                <div className="card-content">
                  <div className="brand-row">
                    <span>{item.brand}</span>
                    <span
                      className={`badge ${item.reviewStatus === "PENDING_REVIEW" ? "amber" : urgent ? "amber" : nearest ? "mint" : "gray"}`}
                    >
                      <span className="tiny-dot" />
                      {item.reviewStatus === "PENDING_REVIEW" ||
                      item.coverages.some((c) => c.status === "UNKNOWN")
                        ? "Needs review"
                        : urgent
                          ? "Expiring soon"
                          : nearest
                            ? "Protected"
                            : item.coverages.some(
                                  (c) => c.status === "UPCOMING",
                                )
                              ? "Starts later"
                              : "Expired"}
                    </span>
                  </div>
                  <Link href={`/appliances/${item.id}`}>
                    <h3>{item.name}</h3>
                  </Link>
                  <div className="serial-line">
                    <span>S/N</span>
                    <code>{item.serialNumber || "Not recorded"}</code>
                    <CopyButton
                      compact
                      text={item.serialNumber}
                      label={`Copy ${item.name} serial number`}
                    />
                  </div>
                  <div className="card-footer">
                    <span>
                      <ShieldCheck size={14} />
                      {nearest
                        ? `${item.coverages.filter((c) => c.status === "ACTIVE" || c.status === "EXPIRING_SOON").length} active ${item.coverages.filter((c) => c.status === "ACTIVE" || c.status === "EXPIRING_SOON").length === 1 ? "coverage" : "coverages"}`
                        : "Documents saved"}
                    </span>
                    <Link href={`/appliances/${item.id}#support`}>
                      Get service <ArrowUpRight size={13} />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {!filtered.length && (
          <div className="empty-state">
            <Package size={42} />
            <h3>
              {items.length
                ? "No appliances match your search."
                : "Let’s protect your first appliance."}
            </h3>
            <p>
              {items.length
                ? "Try another room, serial number or status."
                : "Add an invoice, a serial sticker, or start with the details."}
            </p>
            <button
              className="button secondary"
              onClick={() => {
                if (items.length) {
                  setQuery("");
                  setRoom("All rooms");
                  setStatus("all");
                } else setAdd(true);
              }}
            >
              {items.length ? "Clear filters" : "Add appliance"}
            </button>
          </div>
        )}
      </section>
      <div className="bottom-note">
        <div className="note-icon">
          <Mail size={22} />
        </div>
        <div>
          <strong>Inbox to vault. Without the paperwork.</strong>
          <p>
            Forward an invoice to your personal vault address. We’ll take it
            from there.
          </p>
        </div>
        <Link href="/settings">
          Discover email forwarding <ArrowRight size={15} />
        </Link>
        <span className="badge mint">PRO</span>
      </div>
      <ApplianceEditor open={add} onClose={() => setAdd(false)} />
      <Upgrade open={upgrade} onClose={() => setUpgrade(false)} />
    </div>
  );
}
