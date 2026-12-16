import type { Metadata } from "next";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { WishlyProvider } from "@/hooks/use-wishly";
import { AppShell } from "@/components/layout/app-shell";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Wishly — Every special day, remembered.",
  description:
    "A premium, privacy-first Birthday & Anniversary Reminder app stored locally in your browser.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground selection:bg-fuchsia-200 selection:text-purple-950 dark:selection:bg-purple-900 dark:selection:text-fuchsia-100">
        <WishlyProvider>
          <AppShell>{children}</AppShell>
        </WishlyProvider>
      </body>
    </html>
  );
}
