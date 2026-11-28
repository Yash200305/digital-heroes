import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Digital Heroes Print",
  description: "Web-to-print platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-stone-50 text-neutral-900 antialiased">
        <header className="border-b bg-white">
          <nav className="mx-auto flex max-w-6xl gap-5 p-4 text-sm">
            <Link href="/" className="font-bold">Digital Heroes</Link>
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/admin">Admin</Link>
            <Link href="/login" className="ml-auto">Sign in</Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}