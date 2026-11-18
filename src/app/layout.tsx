import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";

export const metadata: Metadata = {
  title: "CloakFlow AI — Zero-Leak Hybrid AI Shield",
  description:
    "Hide private info on your device first, then analyze safely with Firebase AI Logic Hybrid Inference (Gemini Nano + Cloud Gemini).",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#0ea5e9",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased selection:bg-sky-500/30 selection:text-sky-100">
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}
