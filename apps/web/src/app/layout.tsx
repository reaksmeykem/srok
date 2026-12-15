import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { IconGithub } from "./icons";

export const metadata: Metadata = {
  title: "Srok — Khmer localizer",
  description: "Repo in, reviewed Khmer PR out. Powered by Fireworks Nexus.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Khmer:wght@400;500;600;700&display=swap"
        />
      </head>
      <body>
        <header className="topbar">
          <a className="brand" href="/">
            ស្រុក <span>Srok</span>
          </a>
          <nav className="topbar-right">
            <a href="https://github.com/reaksmeykem/srok" target="_blank" rel="noreferrer">
              <IconGithub />
              GitHub
            </a>
          </nav>
        </header>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
