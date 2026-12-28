import "./globals.css";
import Providers from "./providers";

export const metadata = {
  title: "Hola System",
  description: "Integrated accounting and business management system",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Hola System", statusBarStyle: "black-translucent" },
  icons: {
    icon: [{ url: "/favicon.ico", sizes: "48x48" }, { url: "/icon.svg", type: "image/svg+xml", sizes: "any" }],
    apple: "/icon-192.png",
  },
};
export const viewport = { themeColor: "#0b1f3f", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en" dir="ltr" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* اللغة والاتجاه قبل ما الصفحة تظهر (الأساسي إنجليزي). النصوص مكتوبة بالعربي، فبنخفي الصفحة لحد ما تتترجم عشان العربي ما يبانش الأول */}
        <script dangerouslySetInnerHTML={{ __html: `try{var h=document.documentElement,l=localStorage.getItem("hola_lang")||"en";h.lang=l;h.dir=l==="ar"?"rtl":"ltr";if(l!=="ar"){h.setAttribute("data-i18n-wait","");setTimeout(function(){h.removeAttribute("data-i18n-wait")},4000)}}catch(e){}` }} />
      </head>
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
