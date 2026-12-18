import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Opzy: Never miss an opportunity that fits you",
  description: "Opzy is a personalised opportunity discovery and tracking tool, not a job board. Relevance over volume.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={bricolage.variable}>
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
