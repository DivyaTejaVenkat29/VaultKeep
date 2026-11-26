"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bell, CheckCheck, ArrowUpRight } from "lucide-react";
import { markAllNotificationsRead } from "@/app/actions";
export function NotificationList({
  items,
}: {
  items: {
    id: string;
    title: string;
    body: string;
    read: boolean;
    applianceId: string | null;
    createdAt: string;
  }[];
}) {
  const router = useRouter(),
    [error, setError] = useState("");
  return (
    <>
      <section className="page-heading">
        <div>
          <div className="eyebrow">A GENTLE HEADS-UP</div>
          <h1>A little ahead of the unexpected.</h1>
          <p>Your warranty and care reminders, in one place.</p>
        </div>
        <button
          className="button secondary"
          onClick={async () => {
            try {
              await markAllNotificationsRead();
              router.refresh();
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        >
          <CheckCheck size={17} /> Mark all as read
        </button>
      </section>
      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}
      <section className="panel">
        {items.length ? (
          items.map((n) => (
            <article
              className={`notification-entry ${n.read ? "read" : ""}`}
              key={n.id}
            >
              <span className="notification-icon">
                <Bell size={22} />
              </span>
              <div>
                <div className="eyebrow">
                  {new Date(n.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}{" "}
                  {!n.read && "· NEW"}
                </div>
                <h3>{n.title}</h3>
                <p>{n.body}</p>
                {n.applianceId && (
                  <Link
                    className="text-button"
                    href={`/appliances/${n.applianceId}`}
                  >
                    View appliance <ArrowUpRight size={14} />
                  </Link>
                )}
              </div>
              {!n.read && <span className="nav-dot" />}
            </article>
          ))
        ) : (
          <div className="empty-state">
            <Bell size={40} />
            <h2>A quiet moment.</h2>
            <p>
              You’re all caught up. Upcoming warranty and service reminders will
              appear here.
            </p>
          </div>
        )}
      </section>
    </>
  );
}
