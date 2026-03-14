import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SmartRCM Pro",
  description: "AI-powered revenue cycle management workspace for the SmartRCM hackathon build.",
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
