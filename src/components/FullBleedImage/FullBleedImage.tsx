import type { CSSProperties } from "react";
import Image from "next/image";
import Parallax from "@/components/Parallax/Parallax";
import styles from "./FullBleedImage.module.scss";

type FullBleedImageProps = {
  src: string;
  alt: string;
  id?: string;
  /** La foto se desplaza dentro del marco, más lenta que el scroll */
  parallax?: boolean;
  /** En mobile (foto recortada en vertical): qué parte horizontal mostrar, ej. "85%" */
  mobileFocusX?: string;
};

/**
 * Foto a todo el ancho, de tamaño fijo, que scrollea normal. El efecto lo
 * hace la sección de arriba (envuelta en <Curtain>): se queda atrás y la
 * foto le pasa por encima, como en vesuvio.it. Con `parallax`, además, la
 * foto se mueve en sentido contrario dentro del marco mientras se scrollea.
 */
export default function FullBleedImage({ src, alt, id, parallax = false, mobileFocusX }: FullBleedImageProps) {
  const image = (
    <Image
      src={src}
      alt={alt}
      fill
      sizes="100vw"
      className={styles.image}
      style={mobileFocusX ? ({ "--mobile-focus-x": mobileFocusX } as CSSProperties) : undefined}
    />
  );

  return (
    <section id={id} className={styles.section} data-nav-theme="dark">
      {parallax ? (
        <Parallax cssFallback className={styles.frame}>
          <div className={styles.drift}>{image}</div>
        </Parallax>
      ) : (
        <div className={styles.frame}>{image}</div>
      )}
    </section>
  );
}
