import type { Metadata, Viewport } from "next";
import "@fontsource-variable/vazirmatn";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import "./effects.css";
import "./storefront.css";
import "./header.css";
import "./header-parts.css";
import "./overlays.css";
import "./overlays-parts.css";
import "./forms-auth.css";
import "./mobile.css";
import "./home.css";
import "./admin.css";
import "./catalog.css";
import "./tools.css";
import { readHeaderConfig } from "@/lib/header-store";
import { getCurrentUser } from "@/lib/auth/users";
import { getStorefrontSnapshot } from "@/lib/repositories/catalog";
import { StoreProvider } from "@/components/providers/StoreProvider";
import LumiPet from "@/components/lumi-pet/LumiPet";

export const metadata: Metadata = {
  title: {
    default: "کدرا | بازار اسکریپت، ربات و API",
    template: "%s | کدرا",
  },
  description:
    "کدرا بازار حرفه‌ای اسکریپت، ربات، قالب وردپرس، API و ابزارهای اتوماسیون است؛ با لایسنس معتبر، تحویل خودکار و پشتیبانی واقعی.",
  applicationName: "Kodra",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FCFDFB" },
    { media: "(prefers-color-scheme: dark)", color: "#0D1916" },
  ],
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [config, user, catalog] = await Promise.all([
    readHeaderConfig(),
    getCurrentUser(),
    getStorefrontSnapshot(),
  ]);
  const lang = config.behavior.defaultLanguage ?? "fa";
  const dir = lang === "fa" ? "rtl" : "ltr";

  return (
    <html lang={lang} dir={dir} data-theme="light" suppressHydrationWarning>
      <body>
        <StoreProvider
          initialConfig={config}
          initialUser={user}
          initialProducts={catalog.products}
          initialCategories={catalog.categories}
        >
          {children}
          <LumiPet />
        </StoreProvider>
      </body>
    </html>
  );
}
