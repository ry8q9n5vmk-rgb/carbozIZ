import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-brand" });

export const metadata: Metadata = {
  title: "CarbonIZ - Türkiye'nin CBAM Uyum Platformu",
  description: "Karbon emisyonlarınızı hesaplayın, AB CBAM maliyetlerinizi öngörün ve uyum sürecinizi yönetin.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className="dark">
      <body className={`${inter.className} ${outfit.variable} antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
