import type { Metadata } from "next";
import "@/src/lib/env";

export const metadata: Metadata = {
  title: "Budget Tracker",
  description: "Automatic transaction import and categorization",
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
