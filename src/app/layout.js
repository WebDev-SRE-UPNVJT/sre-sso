import { Inter, Outfit, Montserrat } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const outfit = Outfit({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["800", "900"],
  style: ["normal", "italic"],
});

export const metadata = {
  title: "SRE UPNVJT Account & SSO",
  description: "Single Sign-On terpusat untuk seluruh layanan digital SRE UPN Veteran Jawa Timur.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${outfit.variable} ${montserrat.variable} dark h-full`}
    >
      <body className="min-h-full bg-[#07130e] text-white font-sans antialiased">{children}</body>
    </html>
  );
}
