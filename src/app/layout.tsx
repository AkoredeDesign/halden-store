import type { Metadata } from "next";
import { fontVariables } from "@/styles/fonts";
import "@/styles/tokens.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Halden",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
