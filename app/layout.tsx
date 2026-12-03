import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Matchwise – Sports betting tips community",
  description: "Sports tips, match information, football kits and the Matchwise academy.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US">
      <body>{children}</body>
    </html>
  );
}
