import type { Metadata, Viewport } from "next";
import Nav from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Cats, Dogs & Frogs", template: "%s | Cats, Dogs & Frogs" },
  description: "A quick card game for three e-ink cards each. Play the computer, or watch it play itself.",
};
export const viewport: Viewport = { themeColor: "#fcfcfc" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        {children}
      </body>
    </html>
  );
}
