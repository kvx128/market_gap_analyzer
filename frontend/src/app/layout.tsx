import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aura — Market Intelligence Platform",
  description:
    "Aura analyzes your Amazon product's competitive landscape, identifies the aesthetic gap, and generates a luxury brand identity in under 90 seconds.",
  keywords: ["market intelligence", "brand strategy", "e-commerce", "product photography", "AI"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col bg-black">{children}</body>
    </html>
  );
}
