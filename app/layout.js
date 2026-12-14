import { Noto_Sans_Devanagari } from "next/font/google";
import { GoogleAnalytics } from "@next/third-parties/google";
import "./globals.css";
import SiteMenu from "../components/SiteMenu";
import SiteFooter from "../components/SiteFooter";

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
});

export const metadata = {
  title: "निशांत सॉफ्टवेयर्स — हिंदी में गणित और एक्सेल",
  description:
    "कक्षा 10 तक का गणित, DSA और डेटा साइंस का गणित, और एक्सेल — सब कुछ हिंदी में।",
};

export default function RootLayout({ children }) {
  return (
    <html lang="hi" className={notoDevanagari.className}>
      <body className="bg-white text-gray-900 min-h-screen">
        <SiteMenu />
        {children}
        <SiteFooter />
      </body>
      <GoogleAnalytics gaId="G-FKX0BH3EQ5" />
    </html>
  );
}
