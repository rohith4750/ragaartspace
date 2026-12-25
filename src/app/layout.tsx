import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import Head from "next/head";
import "./globals.css";
import Navbar from "@/components/layouts/Navbar";
import Footer from "@/components/layouts/Footer";
import CartDrawer from "@/components/gallery/CartDrawer";
import ZenSoundscape from "@/components/layouts/ZenSoundscape";
import MobileBottomNav from "@/components/layouts/MobileBottomNav";
import AuthProvider from "@/components/providers/AuthProvider";
import QueryProvider from "@/components/providers/QueryProvider";
import { whatsappUrl } from "@/lib/contact";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-serif",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Raaga Artspace | Mindful & Spiritual Art Gallery",
  description: "Explore spiritual artworks, handmade canvas paintings, and Zen decor. Place orders online and experience mindful design for your home.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable} h-full antialiased`}>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="shortcut icon" href="/favicon.ico" />
      </Head>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans overflow-x-hidden">
        <AuthProvider>
          <QueryProvider>
            <Navbar />
            <main className="flex-grow flex flex-col">
              {children}
            </main>
            <Footer whatsappUrl={whatsappUrl(process.env.SHOP_WHATSAPP, 'Hello! I have a question.')} />
            <MobileBottomNav />
            <CartDrawer />
            <ZenSoundscape />
          </QueryProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
