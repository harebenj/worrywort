import * as React from "react";
import type { Metadata, Viewport } from "next";
import { Roboto } from "next/font/google";
import AppShell from "@/components/AppShell";
import ThemeRegistry from "@/components/ThemeRegistry";
import { WorryProvider } from "@/components/WorryProvider";
import "./globals.css";

const roboto = Roboto({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-roboto",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Worrywort — Worry Tracker & CBT Companion",
  description:
    "Postpone everyday worries to a calm, scheduled Worry Period using Cognitive Behavioral Therapy techniques.",
  applicationName: "Worrywort",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Worrywort",
  },
};

export const viewport: Viewport = {
  themeColor: "#7A1C33",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={roboto.variable}>
      <body>
        <ThemeRegistry>
          <WorryProvider>
            <React.Suspense fallback={null}>
              <AppShell>{children}</AppShell>
            </React.Suspense>
          </WorryProvider>
        </ThemeRegistry>
      </body>
    </html>
  );
}
