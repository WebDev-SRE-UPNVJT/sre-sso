import "@fontsource-variable/inter";
import "@fontsource-variable/outfit";
import "./globals.css";

export const metadata = {
  title: "SRE UPNVJT Account & SSO",
  description: "Single Sign-On terpusat untuk seluruh layanan digital SRE UPN Veteran Jawa Timur.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className="dark h-full">
      <body className="min-h-full bg-[#07130e] text-white font-sans antialiased">{children}</body>
    </html>
  );
}
