import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  // Domaine canonique cible produit (hors prod tant que gate < 90).
  metadataBase: new URL("https://habitalink.dsig-consulting.com"),
  title: {
    default: "HabitaLink 360",
    template: "%s · HabitaLink 360",
  },
  description:
    "Plateforme institutionnelle internationale de financement du logement — éditée par DSIG Consulting (démonstration privée, données synthétiques).",
  applicationName: "HabitaLink 360",
  manifest: "/manifest.webmanifest",
  robots: "index, follow",
  keywords: [
    "HabitaLink 360",
    "financement logement",
    "DSIG Consulting",
    "PropTech",
    "SaaS institutionnel",
    "Afrique de l’Ouest",
    "international",
  ],
  openGraph: {
    title: "HabitaLink 360",
    description:
      "Financement du logement maîtrisé — plateforme institutionnelle internationale DSIG Consulting.",
    locale: "fr_FR",
    alternateLocale: ["en_GB"],
    type: "website",
    siteName: "HabitaLink 360",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${jakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        {children}
        <Toaster position="top-right" />
      </body>
    </html>
  );
}
