import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SmartBin Analytics: Predictive Waste Collection & Monitoring System",
  description:
    "Dual-scope predictive waste collection monitoring, priority dispatch, and Nearest-Neighbor route optimization for BMSIT Yelahanka and BBMP Bengaluru City.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  );
}
