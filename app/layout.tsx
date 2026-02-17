import type { Metadata } from "next";
import "@/src/lib/env";
import "./globals.css";
import { Toaster } from "sonner";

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
      <body>
        {children}
        <Toaster richColors />
      </body>
    </html>
  );
}
