"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Logo from "@/components/Logo/Logo";
import {
  locales,
  localizePath,
  switchLocalePath,
  type Locale,
} from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/es";
import { CTA_HREF, NAV_LINKS } from "@/config/navigation";
import { useScrollFrame } from "@/lib/useScrollFrame";

type NavLink = (typeof NAV_LINKS)[number];
import { SITE, phoneUrl, socialLinks, whatsappUrl } from "@/config/site";
import styles from "./Navbar.module.scss";


type NavbarProps = {
  lang: Locale;
  t: Dictionary["nav"];
  /**
   * Sobre qué arranca la página (lo primero que queda detrás de la barra).
   * La barra ya se dibuja así desde el servidor; si no, aparecía en su
   * versión por defecto y un instante después cambiaba (un pestañeo).
   * glass: hero de foto (home, eventos) · dark: sección oscura · split:
   * foto | formulario (reservas).
   */
  start?: "glass" | "dark" | "split";
};

/**
 * Rect de una sección, recortado por su <Curtain> si tiene uno: el telón
 * corre la sección hacia abajo (transform) mientras sale, pero solo se ve
 * la parte que queda dentro del envoltorio.
 */
function visibleRect(section: Element) {
  const r = section.getBoundingClientRect();
  const clip = section.closest("[data-curtain]");
  if (!clip) return r;
  const c = clip.getBoundingClientRect();
  return { top: Math.max(r.top, c.top), bottom: Math.min(r.bottom, c.bottom) };
}

export default function Navbar({ lang, t, start }: NavbarProps) {
  const ref = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const [isOnDark, setIsOnDark] = useState(start === "glass" || start === "dark");
  const [isOnSplit, setIsOnSplit] = useState(start === "split");
  const [isOnGlass, setIsOnGlass] = useState(start === "glass");
  // Hasta mirar por primera vez qué hay detrás, los cambios de color van sin
  // animación (p. ej. al recargar a mitad de página): si no, se veía un
  // fundido raro al cargar
  const [settled, setSettled] = useState(false);
  const pathname = usePathname();
  // El menú guarda en qué página se abrió: al llegar a otra queda cerrado
  // solo. Así, al elegir una sección, el menú tapa la página vieja hasta que
  // la nueva ya está y recién ahí se va (si se cerraba al tocar el link, se
  // veía un momento la página anterior antes de cambiar).
  const [openOn, setOpenOn] = useState<string | null>(null);
  const isOpen = openOn === pathname;
  const setIsOpen = (open: boolean) => setOpenOn(open ? pathname : null);

  // En cada scroll: cuánto se achica el logo y sobre qué fondo está la barra
  // (oscuro, foto, sección partida)
  const updateBar = (el: HTMLElement) => {
    // Achique del logo: 0 arriba de todo → 1 a los 240px de
    // scroll, con una curva suave. Lo usa el CSS como --shrink.
    const t = Math.min(1, window.scrollY / 240);
    el.style.setProperty("--shrink", (t * t * (3 - 2 * t)).toFixed(4));

    // ¿La barra está sobre alguna sección que coincide con el selector?
    const rect = el.getBoundingClientRect();
    const y = rect.top + rect.height / 2;
    const isOver = (selector: string) =>
      Array.from(document.querySelectorAll(selector)).some((section) => {
        const r = visibleRect(section);
        return r.top <= y && r.bottom >= y;
      });

    // Sección oscura (data-nav-theme="dark"): links, logo y botón en crema
    setIsOnDark(isOver('[data-nav-theme="dark"]'));
    // Hero del home y de eventos (data-nav-glass): pastilla de vidrio claro
    // y botón crema en vez de los verdes
    setIsOnGlass(isOver("[data-nav-glass]"));

    // ¿Está sobre una sección partida en foto | claro (data-nav-split)? Solo
    // desde lg; en mobile la foto va arriba. El logo va en el verde de la
    // pastilla (ver .onSplit en el CSS).
    setIsOnSplit(isOver("[data-nav-split]") && window.matchMedia("(min-width: 1024px)").matches);
  };
  useScrollFrame(ref, updateBar);

  // useScrollFrame ya miró una vez al montar; dos cuadros después se
  // habilitan las animaciones de color
  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setSettled(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);

  // Algunas secciones llegan después que la barra (p. ej. la foto de Entorno,
  // que se carga aparte): al cambiar el contenido de la página, se vuelve a
  // mirar qué hay detrás, sin esperar al primer scroll
  const updateBarRef = useRef(updateBar);
  useEffect(() => {
    updateBarRef.current = updateBar;
  });
  useEffect(() => {
    const main = document.querySelector("main");
    if (!main) return;
    let frame = 0;
    const observer = new MutationObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (ref.current) updateBarRef.current(ref.current);
      });
    });
    observer.observe(main, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  // Con el menú abierto se frena el scroll. Se bloquea en <html> y no en
  // <body>: si el body pasa a tener su propio scroll, la barra sticky se va.
  useEffect(() => {
    if (!isOpen) return;

    const desktop = window.matchMedia("(min-width: 1200px)");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    const onResize = () => desktop.matches && setOpenOn(null);

    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onResize);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onResize);
    };
  }, [isOpen]);

  // Foco: al abrir va al botón de cerrar; al cerrar vuelve al botón de menú
  useEffect(() => {
    if (isOpen) closeRef.current?.focus({ preventScroll: true });
    else if (wasOpen.current) toggleRef.current?.focus({ preventScroll: true });
    wasOpen.current = isOpen;
  }, [isOpen]);

  const close = () => setIsOpen(false);
  // Para los links del menú: si van a otra página no se cierra acá (se
  // cierra al llegar, ver openOn); si es la misma, se cierra ya.
  // Al ir a otra página desde el menú, la nueva aparece de golpe debajo del
  // menú (sin el fundido de _page-transitions.scss): con el fundido, mientras
  // el menú se iba se veía la página vieja.
  const closeIfHere = (to: string) => () => {
    if (to.split("#")[0] === pathname) close();
    else document.documentElement.dataset.menuNav = "";
  };

  // Se quita la marca cuando terminó la transición a la página nueva (si se
  // quitara antes, el fundido arrancaría a mitad de camino)
  useEffect(() => {
    const html = document.documentElement;
    if (!("menuNav" in html.dataset)) return;
    const timer = setTimeout(() => delete html.dataset.menuNav, 1000);
    return () => clearTimeout(timer);
  }, [pathname]);

  const langSwitch = (className?: string) => (
    <div className={[styles.lang, className].filter(Boolean).join(" ")} role="group" aria-label={t.language}>
      {locales.map((code, i) => (
        <span key={code} className={styles.langItem}>
          {i > 0 && <span aria-hidden="true">/</span>}
          <Link
            href={switchLocalePath(pathname, code)}
            className={styles.langButton}
            aria-current={lang === code ? "true" : undefined}
            hrefLang={code}
            lang={code}
            scroll={false}
            onClick={closeIfHere(switchLocalePath(pathname, code))}
          >
            {code.toUpperCase()}
          </Link>
        </span>
      ))}
    </div>
  );

  const href = (path: string) => localizePath(lang, path);
  // Sección actual (también sus subpáginas), para marcarla en la barra.
  // El home ("/") solo cuenta como actual en sí mismo, no en sus subpáginas.
  // Los links con markCurrent: false (Contacto) nunca se marcan.
  const isCurrent = (link: NavLink) =>
    !("markCurrent" in link && !link.markCurrent) &&
    (pathname === href(link.href) || (link.href !== "/" && pathname.startsWith(`${href(link.href)}/`)));

  return (
    <header
      ref={ref}
      className={[
        styles.header,
        !settled && styles.settling,
        isOnDark && styles.onDark,
        isOnSplit && styles.onSplit,
        isOnGlass && styles.onGlass,
      ]
        .filter(Boolean)
        .join(" ")}
      // Queda quieta durante la transición entre páginas (_page-transitions.scss)
      style={{ viewTransitionName: "site-header" }}
    >
      <nav className={styles.bar} aria-label={t.ariaLabel}>
        <Link href={href("/")} className={styles.brand} aria-label={t.home} onClick={closeIfHere(href("/"))}>
          <Logo className={styles.logoMark} />
        </Link>

        <ul className={styles.links}>
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={href(link.href)}
                className={styles.link}
                aria-current={isCurrent(link) ? "page" : undefined}
              >
                {t.links[link.key]}
              </Link>
            </li>
          ))}
        </ul>

        {langSwitch(styles.langDesktop)}

        <Link href={href(CTA_HREF)} className={styles.cta}>
          {t.cta}
          <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
        </Link>

        <button
          ref={toggleRef}
          type="button"
          className={styles.toggle}
          aria-expanded={isOpen}
          aria-controls="mobile-menu"
          aria-label={t.openMenu}
          onClick={() => setIsOpen(true)}
        >
          <span />
          <span />
        </button>
      </nav>

      {/* Menú mobile: panel lateral que entra desde la derecha */}
      <div
        className={[styles.backdrop, isOpen && styles.backdropOpen].filter(Boolean).join(" ")}
        onClick={close}
        aria-hidden="true"
      />

      <div
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label={t.menu}
        data-lenis-prevent
        className={[styles.drawer, isOpen && styles.drawerOpen].filter(Boolean).join(" ")}
        inert={!isOpen}
      >
        <div className={styles.drawerHeader}>
          <span className={styles.chip}>{t.menu}</span>
          <button
            ref={closeRef}
            type="button"
            className={styles.close}
            aria-label={t.closeMenu}
            onClick={close}
          >
            <span />
            <span />
          </button>
        </div>

        <ul className={styles.drawerLinks}>
          {NAV_LINKS.map((link, i) => (
            <li key={link.href} style={{ "--i": i } as CSSProperties}>
              <Link
                href={href(link.href)}
                onClick={closeIfHere(href(link.href))}
                aria-current={isCurrent(link) ? "page" : undefined}
              >
                {t.links[link.key]}
              </Link>
            </li>
          ))}
        </ul>

        <div className={styles.drawerFooter} style={{ "--i": NAV_LINKS.length } as CSSProperties}>
          {/* Redes y contacto, como en el footer */}
          <div className={styles.drawerInfo}>
            <div>
              <p className={styles.chip}>{t.socials}</p>
              <ul className={styles.infoList}>
                {socialLinks.map(({ key, url }) => (
                  <li key={key}>
                    <a href={url} target="_blank" rel="noopener noreferrer">
                      {t[key]}
                    </a>
                  </li>
                ))}
                <li>
                  <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer">
                    {t.whatsapp}
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <p className={styles.chip}>{t.contact}</p>
              <ul className={styles.infoList}>
                <li>
                  <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
                </li>
                <li>
                  <a href={phoneUrl}>{SITE.phone}</a>
                </li>
              </ul>
            </div>
          </div>

          {langSwitch(styles.langDrawer)}
          <Link href={href(CTA_HREF)} className={styles.drawerCta} onClick={closeIfHere(href(CTA_HREF))}>
            {t.cta}
            <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
