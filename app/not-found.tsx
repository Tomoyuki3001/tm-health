import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-5 py-20">
      <h1>This page doesn’t exist.</h1>
      <Link href="/" className="mt-4 inline-block py-2 font-semibold text-accent underline underline-offset-4">Go to the start</Link>
    </main>
  );
}
