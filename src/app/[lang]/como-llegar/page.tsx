import type { Metadata } from "next";
import Navbar from "@/components/Navbar/Navbar";
import Footer from "@/components/Footer/Footer";
import LocationMap from "@/components/LocationMap/LocationMap";
import PageTransition from "@/components/PageTransition/PageTransition";
import { SITE } from "@/config/site";
import { getDictionary, getLocale } from "@/i18n/getDictionary";
import styles from "./page.module.scss";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.meta.comoLlegarTitle, description: t.meta.comoLlegarDescription };
}

/**
 * Cómo llegar: encabezado corto y el mapa con la ubicación (LocationMap).
 */
export default async function ComoLlegarPage() {
  const [lang, t] = await Promise.all([getLocale(), getDictionary()]);
  const c = t.comoLlegar;

  return (
    <PageTransition>
      <Navbar lang={lang} t={t.nav} />
      <main>
        <section className={styles.section} aria-labelledby="como-llegar-title">
          <header className={styles.header}>
            <h1 id="como-llegar-title" className={styles.title}>
              {c.title}
            </h1>
            <p className={styles.text}>{c.text}</p>
          </header>
          <div className={styles.mapWrap}>
            <LocationMap t={c.map} hotelName={SITE.name} />
          </div>
        </section>
      </main>
      <Footer lang={lang} t={t.footer} nav={t.nav} />
    </PageTransition>
  );
}
