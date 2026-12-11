import type { Metadata } from "next";
import "./globals.css";
import "./operations.css";
export const metadata: Metadata = {
  title: "School Desk | Ramanlal Shorawala International School",
  description:
    "The school portal for Ramanlal Shorawala International School, Rawal, Mathura.",
  icons: { icon: "/crest.png", apple: "/crest.png" },
  manifest: "/manifest.webmanifest",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
