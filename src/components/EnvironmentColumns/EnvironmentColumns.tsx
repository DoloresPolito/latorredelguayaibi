import Image from "next/image";
import type { CSSProperties } from "react";
import type { Dictionary } from "@/i18n/dictionaries/es";
import { photoAlt, type EntornoPhoto } from "@/config/entorno";
import { emphasis } from "@/lib/emphasis";
import Parallax from "@/components/Parallax/Parallax";
import Reveal from "@/components/Reveal/Reveal";
import styles from "./EnvironmentColumns.module.scss";

type EnvironmentColumnsProps = {
  t: Dictionary["entorno"]["columns"];
  images: Record<string, string>;
  fallbackAlt: string;
  photos: EntornoPhoto[];
  id?: string;
};

/**
 * Cuánto sube de más cada columna en todo el recorrido (% de su alto). Todas
 * arrancan a la misma altura y cada una va a su propio ritmo.
 */
const SHIFTS = [4, 12, 7, 15];

/** Espacio entre fotos, en anchos de columna (aproximado, solo para repartir) */
const GAP = 0.06;

/** Alto de una foto en anchos de columna, más el espacio que la sigue */
const heightOf = (p: EntornoPhoto) => 1 / Number(ratioOf(p)) + GAP;

/**
 * Reparte las fotos en n columnas para que todas terminen a la misma altura
 * al final del recorrido (su alto menos lo que suben de más), sin huecos abajo:
 * 1. En orden, cada foto va a la columna que queda más corta con ella.
 * 2. Después intercambia fotos de filas vecinas entre columnas mientras eso
 *    empareje los finales; el orden general se mantiene.
 */
function split(photos: EntornoPhoto[], n: number) {
  const columns: EntornoPhoto[][] = Array.from({ length: n }, () => []);
  const end = (c: number) =>
    columns[c].reduce((sum, p) => sum + heightOf(p), 0) * (1 - SHIFTS[c] / 100);
  const spread = () => {
    const ends = columns.map((_, c) => end(c));
    return Math.max(...ends) - Math.min(...ends);
  };

  for (const photo of photos) {
    const after = columns.map((_, c) => (end(c) / (1 - SHIFTS[c] / 100) + heightOf(photo)) * (1 - SHIFTS[c] / 100));
    columns[after.indexOf(Math.min(...after))].push(photo);
  }

  for (let improved = true; improved; ) {
    improved = false;
    for (let a = 0; a < n; a++) {
      for (let b = a + 1; b < n; b++) {
        for (let i = 0; i < columns[a].length; i++) {
          for (let j = Math.max(0, i - 1); j <= Math.min(columns[b].length - 1, i + 1); j++) {
            const before = spread();
            [columns[a][i], columns[b][j]] = [columns[b][j], columns[a][i]];
            if (spread() < before - 1e-9) improved = true;
            else [columns[a][i], columns[b][j]] = [columns[b][j], columns[a][i]];
          }
        }
      }
    }
  }
  return columns;
}

/**
 * Cuánto queda vacío abajo cuando las columnas ya subieron (en anchos de
 * columna): el alto de la grilla menos donde termina la columna más baja.
 * La sección se acorta eso (ver .grid en el SCSS), así el cierre queda cerca
 * de las últimas fotos.
 */
function trimOf(columns: EntornoPhoto[][]) {
  const heights = columns.map((items) => items.reduce((sum, p) => sum + heightOf(p), 0) - GAP);
  const ends = heights.map((h, c) => h * (1 - SHIFTS[c] / 100));
  return Math.max(0, Math.max(...heights) - Math.max(...ends));
}

/** Recorte según la forma de la foto, sin estirar de más las muy anchas o altas. */
const ratioOf = (p: EntornoPhoto) => Math.min(1.6, Math.max(0.6, p.width / p.height)).toFixed(3);

/**
 * Galería del entorno: columnas de fotos que arrancan alineadas y se
 * deslizan con el scroll a distintas velocidades,
 * con el título fijo arriba mientras pasan. Cuatro columnas en desktop y
 * dos en mobile: se arman las dos versiones y el CSS muestra la que va.
 */
export default function EnvironmentColumns({ t, images, fallbackAlt, photos, id = "paisajes" }: EnvironmentColumnsProps) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <Reveal className={styles.header} threshold={0.4}>
        <p className={styles.eyebrow}>
          <span className={styles.rule} aria-hidden="true" />
          {t.eyebrow}
        </p>
        <h2 id={`${id}-title`} className={styles.title}>
          {emphasis(t.title)}
        </h2>
      </Reveal>

      {([4, 2] as const).map((n) => {
        const columns = split(photos, n);
        return (
        <Parallax
          key={n}
          className={`${styles.grid} ${n === 4 ? styles.desktop : styles.mobile}`}
          style={{ "--trim": trimOf(columns).toFixed(3) } as CSSProperties}
          cssFallback
        >
          {columns.map((items, c) => (
            <ul key={c} className={styles.column} style={{ "--shift": `${SHIFTS[c]}%` } as CSSProperties}>
              {items.map((image) => (
                <li key={image.src} className={styles.item} style={{ "--ratio": ratioOf(image) } as CSSProperties}>
                  <Image
                    src={image.src}
                    width={image.width}
                    height={image.height}
                    alt={photoAlt(images, fallbackAlt, image)}
                    sizes={n === 4 ? "25vw" : "50vw"}
                    className={styles.image}
                  />
                </li>
              ))}
            </ul>
          ))}
        </Parallax>
        );
      })}
    </section>
  );
}
