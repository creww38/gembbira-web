import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/toast";
import { SplashGate } from "@/components/splash";
import { AuthProvider } from "@/lib/auth";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
export const metadata: Metadata = {
  title: "GEMBBIRA — Grow Better, Build Smarter",
  description: "Platform monitoring pemberian pakan ayam dan penyiraman tanaman berbasis dokumentasi foto.",
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#FAFAF0" }],
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className={`${jakarta.variable} antialiased`}>
        <AuthProvider>
          <ToastProvider>
            <SplashGate>{children}</SplashGate>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
