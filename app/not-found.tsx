import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="wrap notfound">
      <h1>Page not found</h1>
      <p>The page you’re looking for doesn’t exist.</p>
      <p><a href="/">Go to MediBot</a></p>
    </main>
  );
}
