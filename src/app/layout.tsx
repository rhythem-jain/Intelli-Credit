import type { Metadata } from "next"
import { Inter } from "next/font/google"
import { Geist_Mono } from "next/font/google"
import "./globals.css"
import { Sidebar } from "@/components/layout/Sidebar"
import { AppShell } from "@/components/layout/AppShell"
import { Toaster } from "sonner"

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
})
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Intelli-Credit AI",
  description: "AI-Powered Credit Decisioning Engine for Indian MSME lending.",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${geistMono.variable} bg-[#040608] text-white antialiased font-sans`}>
        <AppShell>
          <div className="ambient-bg"><div className="ambient-orb-3" /></div>
          <div className="relative z-10 flex min-h-screen">
            <Sidebar />
            <main className="flex-1 overflow-y-auto p-6 lg:p-8">
              <div className="max-w-7xl mx-auto">
                {children}
              </div>
            </main>
          </div>
        </AppShell>
        <Toaster theme="dark" position="bottom-right" richColors />
      </body>
    </html>
  )
}
