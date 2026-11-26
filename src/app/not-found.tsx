import Link from "next/link";
export default function NotFound() {
  return (
    <div className="empty-state">
      <h1>This item isn’t in your vault.</h1>
      <p>It may have been removed or belong to another household.</p>
      <Link className="button primary" href="/">
        Back to overview
      </Link>
    </div>
  );
}
