import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BriefReady — a brief that refuses to guess",
  description:
    "Paste a project request. Get back what is confirmed, what is unclear, what is missing, and the questions to send the client.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
