import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SmartRCM",
  description: "Revenue cycle management workspace for staff operations and patient billing.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-slate-950 antialiased">
        {children}
      </body>
    </html>
  );
}
