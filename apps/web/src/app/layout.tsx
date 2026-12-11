import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const fontVars = {
  "--font-sans": '"DSIG Open Sans"',
  "--font-heading": '"DSIG Open Sans"',
} as CSSProperties;

export const metadata: Metadata = {
  title: {
    default: "HabitaLink 360",
    template: "%s · HabitaLink 360",
  },
  description:
    "Plateforme souveraine de financement du logement et de gestion immobilière institutionnelle — éditée par DSIG Consulting.",
  applicationName: "HabitaLink 360",
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased" style={fontVars}>
      <body className="min-h-full flex flex-col font-sans">
        {children}
        <Toaster position="top-right" />
      </body>
    </html>
  );
}
