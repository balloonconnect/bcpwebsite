import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-site flex-col items-start justify-center px-6 pt-32 md:px-10">
      <p className="label">404</p>
      <h1 className="mt-4 font-display text-6xl font-light md:text-8xl">This page has washed away.</h1>
      <Link href="/" className="btn-primary mt-10">Back home</Link>
    </div>
  );
}
