import type { Metadata } from "next";
import SmoothScroll from "@/components/SmoothScroll/SmoothScroll";
import { SITE } from "@/config/site";
import { locales } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/getDictionary";
import { interTight, italiana } from "@/styles/fonts";
import "@/styles/globals.scss";

// Genera /es y /en de forma estática
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const [lang, t] = await Promise.all([getLocale(), getDictionary()]);

  // Vista previa al compartir el link (WhatsApp, redes): la foto del hero,
  // recortada a 1200×630 en public/og.jpg. La URL completa la arma Next con
  // el dominio del deploy (en Vercel lo detecta solo; en otro hosting, sumar
  // metadataBase con el dominio).
  const shareImage = { url: "/og.jpg", width: 1200, height: 630, alt: t.hero.imageAlt };

  return {
    title: t.meta.title,
    description: t.meta.description,
    openGraph: {
      type: "website",
      siteName: SITE.name,
      locale: lang === "es" ? "es_AR" : "en_US",
      title: t.meta.title,
      description: t.meta.description,
      images: [shareImage],
    },
    twitter: {
      card: "summary_large_image",
      images: [shareImage],
    },
    icons: {
      icon: [
        { url: "/favicon-96x96.png", type: "image/png", sizes: "96x96" },
        { url: "/favicon.svg", type: "image/svg+xml" },
      ],
      shortcut: "/favicon.ico",
      apple: "/apple-touch-icon.png",
    },
    manifest: "/site.webmanifest",
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const lang = await getLocale();
  return (
    <html
      lang={lang}
      // Tipografías de la web como variables CSS (--font-sans, --font-italiana)
      className={`${interTight.variable} ${italiana.variable}`}
      // Que Next saque el scroll suave al cambiar de página (si no, el salto
      // arriba de todo se anima y termina en cualquier lado)
      data-scroll-behavior="smooth"
      // <Opening> marca data-intro antes de hidratar
      suppressHydrationWarning
    >
      <body>
        <SmoothScroll />
        <div className="frame">{children}</div>
      </body>
    </html>
  );
}
