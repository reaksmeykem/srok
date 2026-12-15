import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Srok — Khmer localizer",
  description: "Repo in, reviewed Khmer PR out. Powered by Fireworks Nexus.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <a className="brand" href="/">
            ស្រុក <span>Srok</span>
          </a>
          <span className="tagline">Khmer-first app localizer · Fireworks Nexus</span>
        </header>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
