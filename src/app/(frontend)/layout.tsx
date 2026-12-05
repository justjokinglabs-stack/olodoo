import React from "react"
import type { Metadata, Viewport } from "next"
import { Archivo_Black, Plus_Jakarta_Sans, Space_Mono } from "next/font/google"
import "./styles.css"

const archivoBlack = Archivo_Black({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
})

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
})

const spaceMono = Space_Mono({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-mono",
})

const title = "OLODO UPRISING — Party Game"
const description = "Pass-and-play and linked multi-phone party games."

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  title,
  description,
  // Kept out of search engines until the public launch (phase 3), as before the move.
  robots: { follow: false, index: false },
  openGraph: { title, description },
}

// viewport-fit=cover lets the game fill the notch area; the shell pads it with safe-area insets (P2.18).
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#120b24",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${archivoBlack.variable} ${plusJakartaSans.variable} ${spaceMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-dvh bg-[#08060d] text-ghost antialiased"
      >
        <div id="root" tabIndex={-1}>
          {children}
        </div>
      </body>
    </html>
  )
}
