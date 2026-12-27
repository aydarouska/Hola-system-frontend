"use client";
import { useEffect, useState } from "react";
import { Provider } from "react-redux";
import { makeStore } from "@/store/store";
import { startI18n } from "@/lib/i18n";

export default function Providers({ children }) {
  const [store] = useState(makeStore);
  // تسجيل الـ service worker عشان البرنامج يتسطب كتطبيق (على الموبايل أو الكمبيوتر)
  useEffect(() => { if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {}); }, []);
  // اللغة المحفوظة على الجهاز (أو الإنجليزي)؛ اللغة الافتراضية للشركة بتتطبق بعد الدخول من layout البرنامج
  useEffect(() => { startI18n(); }, []);
  return <Provider store={store}>{children}</Provider>;
}
