import type { Metadata, Viewport } from "next";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { El_Messiri, Mulish } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/layouts/Navbar";
import Footer from "@/components/layouts/Footer";
import CartDrawer from "@/components/gallery/CartDrawer";
import ZenSoundscape from "@/components/layouts/ZenSoundscape";
import MobileBottomNav from "@/components/layouts/MobileBottomNav";
import AuthProvider from "@/components/providers/AuthProvider";
import MaterialProvider from "@/components/providers/MaterialProvider";
import QueryProvider from "@/components/providers/QueryProvider";
import { whatsappUrl } from "@/lib/contact";
import { IS_ADMIN_ONLY } from "@/lib/site";

const text = Mulish({ variable: "--font-text", subsets: ["latin"] });

// Its strokes get wider at the ends, like the letters of our logo.
const title = El_Messiri({ variable: "--font-title", subsets: ["latin"] });

const adminMetadata: Metadata = { title: "Raaga Control", robots: { index: false, follow: false } };

const shopMetadata: Metadata = {
  title: "Raaga Artspace | Hand-painted Telugu art for your home",
  description: "Hand-painted trays, Little Ganeshas, frames and paintings, or a piece made just for you.",
};

export const metadata = IS_ADMIN_ONLY ? adminMetadata : shopMetadata;

// The browser bar of a phone gets the colour of our menu.
// "cover" lets the bars at the bottom keep clear of the line that iPhones have there.
export const viewport: Viewport = { themeColor: "#7e1d17", viewportFit: "cover" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${text.variable} ${title.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        {/* The styles of Material UI go in a layer, so that classes on an element win from them. */}
        <AppRouterCacheProvider options={{ enableCssLayer: true }}>
          <MaterialProvider>
            <AuthProvider>
              <QueryProvider>
                {!IS_ADMIN_ONLY && <Navbar />}
                <main className="flex-grow flex flex-col">
                  {children}
                </main>
                {!IS_ADMIN_ONLY && (
                  <>
                    <Footer whatsappUrl={whatsappUrl(process.env.SHOP_WHATSAPP, 'Hello! I have a question.')} />
                    <MobileBottomNav />
                    <CartDrawer />
                    <ZenSoundscape />
                  </>
                )}
              </QueryProvider>
            </AuthProvider>
          </MaterialProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
