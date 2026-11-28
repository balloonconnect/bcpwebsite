import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[80vh] flex-col items-start justify-center px-[var(--gutter)] pt-[var(--header-h)]">
      <p className="eyebrow">404</p>
      <h1 className="display-l mt-4 font-display">This frame is missing.</h1>
      <p className="mt-4 text-mute">The page you're looking for doesn't exist or has moved.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="btn-primary">Home</Link>
        <Link href="/portfolio/" className="btn-ghost">Portfolio</Link>
      </div>
    </div>
  );
}
