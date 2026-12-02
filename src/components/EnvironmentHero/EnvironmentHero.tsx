import Image from "next/image";
import { ChevronDown } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries/es";
import { photoAlt, type EntornoPhoto } from "@/config/entorno";
import { emphasis } from "@/lib/emphasis";
import styles from "./EnvironmentHero.module.scss";

type EnvironmentHeroProps = {
  t: Dictionary["entorno"]["hero"];
  images: Record<string, string>;
  fallbackAlt: string;
  photo: EntornoPhoto | undefined;
  /** id de la sección siguiente, para la flecha de scroll */
  nextSectionId: string;
  id?: string;
};

/**
 * Apertura de la página Entorno: una foto a pantalla completa (como el hero
 * de Eventos) con la frase abajo a la izquierda, sobre un degradé oscuro.
 */
export default function EnvironmentHero({
  t,
  images,
  fallbackAlt,
  photo,
  nextSectionId,
  id = "entorno",
}: EnvironmentHeroProps) {
  return (
    <section id={id} className={styles.hero} aria-labelledby={`${id}-title`} data-nav-theme="dark">
      <div className={styles.media}>
        {photo && (
          <Image
            src={photo.src}
            alt={photoAlt(images, fallbackAlt, photo)}
            fill
            priority
            sizes="100vw"
            className={styles.image}
          />
        )}
        <span className={styles.shade} aria-hidden="true" />
      </div>

      <div className={styles.content}>
        <p className={styles.eyebrow}>
          <span className={styles.rule} aria-hidden="true" />
          {t.eyebrow}
        </p>
        <h1 id={`${id}-title`} className={styles.title}>
          {emphasis(t.title)}
        </h1>
      </div>

      <a href={`#${nextSectionId}`} className={styles.down} aria-label={t.next}>
        <ChevronDown size={18} strokeWidth={1.5} aria-hidden="true" />
      </a>
    </section>
  );
}

/**
 * Lugar del hero mientras se cargan las fotos (Suspense en la página): mismo
 * alto y fondo verde, así el texto de abajo no salta y la navbar ya sabe
 * que arranca sobre una sección oscura.
 */
export function EnvironmentHeroPlaceholder() {
  return (
    <div className={styles.hero} data-nav-theme="dark" aria-hidden="true">
      <div className={styles.media} />
    </div>
  );
}
