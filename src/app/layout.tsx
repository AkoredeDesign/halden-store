import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/styles/fonts";
import "@/styles/tokens.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Halden",
  description: "Halden is a concept store by Ecom Elevate: men's suede footwear in warm neutrals. No real orders.",
  // Concept store: the whole site is noindex (also sent as an X-Robots-Tag
  // header from next.config.ts). robots.txt stays open so crawlers can read it.
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <main id="main" tabIndex={-1}>
          {children}
        </main>
      </body>
    </html>
  );
}
