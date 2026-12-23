import type { Metadata } from "next";
import { Cinzel, Inter, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";

import { Footer, ParchmentOverlay } from "@/components/hud";
import { AppNavbar, AuthLockProvider, UnlockModal } from "@/features/auth-lock";

import "./globals.css";

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-cinzel",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Crimson Archive — Andrés Joshua Rodríguez Guerrero",
  description:
    "Archivo táctico editorial y plataforma personal de Andrés Joshua Rodríguez Guerrero.",
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: Readonly<RootLayoutProps>) {
  return (
    <html lang="es" className={`${cinzel.variable} ${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="flex min-h-screen flex-col bg-canvas font-sans text-ink-primary antialiased">
        <AuthLockProvider>
          <ParchmentOverlay />
          <AppNavbar />
          <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:px-8 md:py-16">
            {children}
          </main>
          <Footer />
          <UnlockModal />
        </AuthLockProvider>
      </body>
    </html>
  );
}
