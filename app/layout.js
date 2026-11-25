import "./globals.css";
import Providers from "./providers";

export const metadata = {
  title: "Hola System",
  description: "النظام المحاسبي والإداري المتكامل",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Hola System", statusBarStyle: "black-translucent" },
  icons: { apple: "/icon-192.png" },
};
export const viewport = { themeColor: "#0b1f3f", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* اتجاه الصفحة حسب اللغة المحفوظة قبل ما الصفحة تظهر */}
        <script dangerouslySetInnerHTML={{ __html: `try{var l=localStorage.getItem("hola_lang");if(l&&l!=="ar"){document.documentElement.dir="ltr";document.documentElement.lang=l}}catch(e){}` }} />
      </head>
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
