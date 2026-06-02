import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Intertemporal System — The 14 Lionels",
  description: "Sleek scheduling, logging, and capacity management system for tracking the 14 weekly versions of Lionel.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
