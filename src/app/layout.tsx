import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/base/toast/toast";
import { DirectionProvider } from "@/components/foundations/direction/direction";
import "@/styles/globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: "Aloka CRM — Lead Management Dashboard",
  description: "Aloka CRM — Plotted development lead management & sales operations",
  icons: {
    apple: "/brand/aloka-mark.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-background-full text-text-primary">
        <DirectionProvider locale="en-US">
          {children}
          <Toaster />
        </DirectionProvider>
      </body>
    </html>
  );
}
