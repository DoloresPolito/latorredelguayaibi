"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import type { Map as LeafletMap } from "leaflet";
import type { Dictionary } from "@/i18n/dictionaries/es";
import { HOTEL_LOCATION, MAP_FRAME, MAP_PLACES } from "@/config/location";
import styles from "./LocationMap.module.scss";

type LocationMapProps = {
  t: Dictionary["comoLlegar"]["map"];
  /** Nombre del hotel (aparece bajo el pin y en la tarjeta) */
  hotelName: string;
};

// Ruta en Google Maps y coordenadas del hotel (botones de abajo)
const COORDS = `${HOTEL_LOCATION.lat.toFixed(6)}, ${HOTEL_LOCATION.lng.toFixed(6)}`;
const ROUTE_URL = `https://www.google.com/maps/dir/?api=1&destination=${HOTEL_LOCATION.lat},${HOTEL_LOCATION.lng}`;

/** Escapa texto para meterlo en el HTML de los íconos de Leaflet */
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Mapa "dibujado" con la ubicación del hotel (versión React de public/mapa.html).
 * Base Esri Light Gray entintada sobre papel crema, pin con la torre, nombres
 * de pueblos según el zoom y, abajo, botones para abrir la ruta en Google
 * Maps y para copiar las coordenadas.
 * Leaflet usa window, así que se carga recién en el navegador.
 */
export default function LocationMap({ t, hotelName }: LocationMapProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState<"ok" | "error" | null>(null);

  useEffect(() => {
    let cancelled = false;
    let map: LeafletMap | undefined;

    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !mapRef.current) return;

      const { lat, lng } = HOTEL_LOCATION;
      // La rueda no hace zoom hasta hacer clic (ver abajo), y en pantallas
      // táctiles un dedo scrollea la página (el mapa se mueve con dos dedos
      // o con los botones): así el mapa nunca "atrapa" el scroll
      // zoomSnap fino: el encuadre inicial se ajusta al ancho del mapa sin
      // saltar a un zoom entero (los botones + / − siguen de a 1)
      map = L.map(mapRef.current, {
        zoomControl: false,
        scrollWheelZoom: false,
        dragging: !L.Browser.mobile,
        zoomSnap: 0.25,
      });
      L.control.zoom({ position: "topright", zoomInTitle: t.zoomIn, zoomOutTitle: t.zoomOut }).addTo(map);

      // Base "dibujada": Esri Light Gray, entintada con CSS
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        {
          attribution: "Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap",
          maxZoom: 16,
          className: styles.baseLayer,
        },
      ).addTo(map);
      // Rutas encima, muy suaves (tiles de un zoom más, a la mitad: líneas más finas)
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 16, maxNativeZoom: 17, tileSize: 128, zoomOffset: 1, className: styles.roadsLayer },
      ).addTo(map);

      // Trazo irregular tipo dibujo (no en Safari, que no lo soporta bien)
      if (!/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) {
        wrapRef.current?.classList.add(styles.sketch);
      }

      // Pin del hotel
      const name = esc(hotelName);
      const pin = L.divIcon({
        className: "",
        iconSize: [0, 0],
        html:
          `<div class="${styles.pin}"><span class="${styles.pinTip}"></span>` +
          `<span class="${styles.pinBubble}"><span class="${styles.pinLogo}"></span></span>` +
          `<span class="${styles.pinName}">${name}</span></div>`,
      });
      // Solo marca el lugar: sin tarjeta al tocarlo
      L.marker([lat, lng], { icon: pin, title: hotelName, interactive: false, keyboard: false, zIndexOffset: 1000 }).addTo(map);

      // Nombres de lugares, cada uno desde cierto zoom
      const places = MAP_PLACES.map((place) => {
        const icon = L.divIcon({
          className: "",
          iconSize: [0, 0],
          html: `<div class="${styles.place} ${styles[place.type]}"><span class="${styles.dot}"></span><span>${esc(place.name)}</span></div>`,
        });
        return { place, m: L.marker([place.lat, place.lng], { icon, interactive: false, keyboard: false }) };
      });
      const updatePlaces = () => {
        const z = map!.getZoom();
        places.forEach(({ place, m }) => {
          if (z >= place.minZoom) {
            if (!map!.hasLayer(m)) m.addTo(map!);
          } else if (map!.hasLayer(m)) map!.removeLayer(m);
        });
      };
      map.on("zoomend", updatePlaces);

      // Encuadre inicial
      map.fitBounds(L.latLngBounds(MAP_FRAME));
      updatePlaces();

      // Rueda del mouse: solo después de hacer clic en el mapa (no "atrapa" el scroll)
      map.on("click", () => map!.scrollWheelZoom.enable());
      map.getContainer().addEventListener("mouseleave", () => map!.scrollWheelZoom.disable());

    })();

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [t, hotelName]);

  // Copiar coordenadas (botón de abajo): avisa en el mismo botón y vuelve
  // al texto original a los 2,5 s; si el navegador no deja, las muestra
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copyCoords = async () => {
    try {
      await navigator.clipboard.writeText(COORDS);
      setCopied("ok");
    } catch {
      setCopied("error");
    }
  };

  return (
    <div ref={wrapRef} className={styles.map}>
      {/* Filtro del trazo irregular (lo usan los tiles con .sketch) */}
      <svg width="0" height="0" className={styles.defs} aria-hidden="true">
        <filter id="tg-trazo" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="r" />
          <feDisplacementMap in="SourceGraphic" in2="r" scale="3.5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div ref={mapRef} className={styles.canvas} role="region" aria-label={t.ariaLabel} />
      <div className={styles.controls}>
        <a
          href={ROUTE_URL}
          className={`${styles.btn} ${styles.btnStrong}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t.directions}
          <ArrowRight size={18} strokeWidth={1.4} aria-hidden="true" />
        </a>
        <button type="button" className={styles.btn} onClick={copyCoords} aria-live="polite">
          {copied === "ok" ? t.copied : copied === "error" ? COORDS : t.copyCoords}
        </button>
      </div>
    </div>
  );
}
