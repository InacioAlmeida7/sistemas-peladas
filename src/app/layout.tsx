import type { Metadata, Viewport } from "next";
import { Albert_Sans, JetBrains_Mono, Saira_Condensed } from "next/font/google";
import { AuthProvider } from "@/components/AuthProvider";
import "./globals.css";

const sairaCondensed = Saira_Condensed({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["700", "800"],
});

const albertSans = Albert_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-outlier",
  subsets: ["latin"],
  weight: ["500", "600"],
});

export const metadata: Metadata = {
  title: "Peladas IFES | Liga Esportiva & Rateio Pix",
  description:
    "Gestão de peladas de vôlei, futebol society e basquete com fila FIFO, sorteio equilibrado por posição, avaliação pós-jogo, MVP e rateio Pix.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0A1833",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${sairaCondensed.variable} ${albertSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-dvh bg-[var(--color-paper)] font-sans text-[var(--color-ink)] antialiased">
        <a href="#conteudo-principal" className="skip-link">
          Pular para o conteúdo principal
        </a>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
