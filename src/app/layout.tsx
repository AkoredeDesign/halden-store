import type { Metadata, Viewport } from "next";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { CartProvider } from "@/components/cart/CartProvider";
import { Footer } from "@/components/footer/Footer";
import { buildCartCatalogue } from "@/lib/cart-catalogue";
import { Header } from "@/components/header/Header";
import { PageWipe } from "@/components/transition/PageWipe";
import { FavouritesAnnouncer } from "@/components/favourites/FavouritesAnnouncer";
import { SearchOverlay } from "@/components/search/SearchOverlay";
import { collections } from "@/data/collections";
import { buildSearchIndex } from "@/lib/search-index";
import { noFlashScript, noScriptStyle } from "@/lib/no-flash";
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
        {/* Without JavaScript, controls that need it (filters, sort) are hidden rather than left dead. */}
        <noscript dangerouslySetInnerHTML={{ __html: noScriptStyle }} />
      </head>
      <body>
        <CartProvider catalogue={buildCartCatalogue()}>
          <a className="skip-link" href="#main">
            Skip to content
          </a>
          <Header />
          <main id="main" tabIndex={-1}>
            {children}
          </main>
          <Footer />
          <CartDrawer />
          <SearchOverlay index={buildSearchIndex()} collections={collections.map(({ handle, title }) => ({ handle, title }))} />
          <FavouritesAnnouncer />
          <PageWipe />
        </CartProvider>
      </body>
    </html>
  );
}
