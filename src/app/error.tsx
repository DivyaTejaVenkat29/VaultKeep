"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="empty-state">
      <h1>We couldn’t open your vault.</h1>
      <p>Please try again. Your saved documents are still safe.</p>
      <button className="button primary" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
