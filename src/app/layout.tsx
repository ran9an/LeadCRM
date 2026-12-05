import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/base/toast/toast";
import "@/styles/globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: "PulseCRM — Lead Management Dashboard",
  description: "Lead management CRM dashboard built with BoardUI",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-background-full text-text-primary">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
