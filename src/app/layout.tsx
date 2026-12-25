import "@fontsource/barlow/latin-400.css"
import "@fontsource/barlow/latin-500.css"
import "@fontsource/barlow/latin-600.css"
import "@fontsource/barlow/latin-700.css"
import "./globals.css"

import type { Metadata, Viewport } from "next"
import { ThemeProvider } from "next-themes"

import { Boot } from "@/components/learn/boot"

export const metadata: Metadata = {
  title: { default: "Einstieg | آلمانی از صفر تا A2", template: "%s | Einstieg" },
  description: "آموزش آلمانی برای فارسی‌زبان‌ها: ۱۸ ایستگاه از A1 تا A2، با تلفظ، گرامر و آلمانی روزمره.",
  applicationName: "Einstieg",
  appleWebApp: { capable: true, title: "Einstieg", statusBarStyle: "default" },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // The answer bar stays above the phone keyboard.
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "white" },
    { media: "(prefers-color-scheme: dark)", color: "black" },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" data-dark-theme="blue" suppressHydrationWarning>
      <body className="bg-background text-foreground antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
        </ThemeProvider>
        <Boot />
      </body>
    </html>
  )
}
