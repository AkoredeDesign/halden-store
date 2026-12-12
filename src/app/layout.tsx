import type { Metadata, Viewport } from "next";
import { Footer } from "@/components/footer/Footer";
import { Header } from "@/components/header/Header";
import { noFlashScript } from "@/lib/no-flash";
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
    // suppressHydrationWarning: the head script adds class "js" before React
    // hydrates, so the class list differs from the server HTML on purpose.
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFlashScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Header />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
