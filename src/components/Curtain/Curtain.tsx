"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { prefersReducedMotion, supportsScrollTimeline, useScrollFrame } from "@/lib/useScrollFrame";
import styles from "./Curtain.module.scss";

type CurtainProps = {
  children: ReactNode;
  /** Cuánto se queda atrás el contenido al salir: 0 = scroll normal, 1 = queda fijo */
  lag?: number;
  /** Oscurecimiento máximo mientras la sección siguiente lo tapa (0 a 1) */
  shade?: number;
  /**
   * Frenar de a poco: el contenido arranca a la velocidad del scroll y se va
   * quedando atrás (curva ease-in), sin cambio brusco de velocidad. Hace
   * falta en las secciones del medio de la página: el efecto empieza cuando
   * su borde de arriba toca el tope de la pantalla, con la sección siguiente
   * ya a mitad de camino, y si frena de golpe se nota un tirón. Una sección
   * que arranca arriba de todo (el hero) puede ir lineal: ya está quieta.
   */
  smooth?: boolean;
  /**
   * Sin efecto en mobile (menos de 768px, el breakpoint md): ahí el contenido
   * scrollea normal. En celulares el telón entorpece el scroll.
   */
  desktopOnly?: boolean;
};

/** Debajo del breakpoint md (mismo valor que $breakpoints en el SCSS) */
const isMobile = () => window.matchMedia("(max-width: 767.98px)").matches;

/** Curva ease-in (cuadrática): la misma que cubic-bezier(0.11, 0, 0.5, 0) del SCSS */
const easeIn = (p: number) => p * p;

/**
 * Efecto "telón" (como en vesuvio.it): mientras la sección sale por arriba,
 * su contenido baja más lento que el scroll y se oscurece apenas, así la
 * sección siguiente parece deslizarse por encima. El recorte lo hace el
 * propio envoltorio (overflow: clip), sin tocar el componente de adentro.
 *
 * El transform se escribe solo cuando hay desplazamiento: en reposo no crea
 * un contexto de apilamiento (la bienvenida del Hero necesita levantar el
 * título por encima de todo con z-index).
 *
 * Donde el navegador soporta animaciones ligadas al scroll (animation-timeline)
 * el movimiento lo hace el CSS, sincronizado con el scroll nativo: con JS, en
 * celulares el contenido llegaba un frame tarde y "temblaba". El JS queda
 * solo como respaldo para navegadores viejos.
 */
export default function Curtain({ children, lag = 0.5, shade = 0.4, smooth = true, desktopOnly = false }: CurtainProps) {
  const ref = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLSpanElement>(null);

  useScrollFrame(
    ref,
    (el) => {
      const inner = innerRef.current;
      const veil = veilRef.current;
      if (!inner || !veil) return;
      if (desktopOnly && isMobile()) {
        inner.style.transform = "";
        veil.style.opacity = "";
        return;
      }
      const rect = el.getBoundingClientRect();
      // 0 con el borde de arriba en el tope de la pantalla → 1 cuando ya salió entera
      const linear = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height)));
      const p = smooth ? easeIn(linear) : linear;
      inner.style.transform = p > 0 ? `translate3d(0, ${(p * rect.height * lag).toFixed(1)}px, 0)` : "";
      veil.style.opacity = (p * shade).toFixed(3);
    },
    {
      whileVisible: true,
      skip: () => prefersReducedMotion() || supportsScrollTimeline(), // con animation-timeline lo hace el CSS
    },
  );

  return (
    <div
      ref={ref}
      className={[styles.curtain, smooth && styles.smooth, desktopOnly && styles.desktopOnly].filter(Boolean).join(" ")}
      style={{ "--curtain-lag": lag, "--curtain-shade": shade } as CSSProperties}
      data-curtain
    >
      <div ref={innerRef} className={styles.inner}>
        {children}
      </div>
      <span ref={veilRef} className={styles.veil} aria-hidden="true" />
    </div>
  );
}
