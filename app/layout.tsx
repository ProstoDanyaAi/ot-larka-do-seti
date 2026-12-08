import type { Metadata } from "next"
import { Press_Start_2P, VT323 } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"

const fontPixelHead = Press_Start_2P({
  weight: "400",
  subsets: ["latin", "cyrillic"],
  variable: "--font-pixel-head",
})

const fontPixelText = VT323({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-pixel-text",
})

export const metadata: Metadata = {
  title: "От ларька до сети — pixel tycoon",
  description: "Пиксельная игра про развитие торгового бизнеса от ларька до сети магазинов.",
  icons: { icon: "/favicon.svg" },
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1a1c2c",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="ru"
      suppressHydrationWarning
      className={`${fontPixelHead.variable} ${fontPixelText.variable} dark`}
    >
      <body className="min-h-svh antialiased">
        <ThemeProvider defaultTheme="dark" enableSystem={false} forcedTheme="dark">
          <TooltipProvider>
            {children}
            <Toaster richColors position="top-center" />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}