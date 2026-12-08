import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-5xl font-bold">404</h1>
      <p className="text-slate-300">This page does not exist.</p>
      <Link href="/" className="text-emerald-400 underline">Return home</Link>
    </main>
  );
}
