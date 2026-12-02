// Datos del mapa de /como-llegar (LocationMap). Los nombres de lugares son
// nombres propios: no se traducen.

export const HOTEL_LOCATION = { lat: -29.28173, lng: -57.94357 };

export type MapPlaceType = "city" | "town" | "area";

/**
 * Lugares con nombre en el mapa (coordenadas aproximadas del centro).
 * type: "city" (más grande), "town" o "area" (sin punto, en mayúsculas).
 * minZoom: zoom desde el que aparece.
 */
export const MAP_PLACES: { name: string; lat: number; lng: number; type: MapPlaceType; minZoom: number }[] = [
  { name: "Mercedes", lat: -29.1833, lng: -58.075, type: "city", minZoom: 7 },
  { name: "Curuzú Cuatiá", lat: -29.7917, lng: -58.0544, type: "city", minZoom: 8 },
  { name: "Paso de los Libres", lat: -29.7125, lng: -57.0875, type: "city", minZoom: 8 },
  { name: "Goya", lat: -29.14, lng: -59.265, type: "city", minZoom: 8 },
  { name: "Perugorría", lat: -29.3417, lng: -58.6097, type: "town", minZoom: 8.5 },
  { name: "Colonia Carlos Pellegrini", lat: -28.537, lng: -57.172, type: "town", minZoom: 8 },
  { name: "Esteros del Iberá", lat: -28.45, lng: -57.4, type: "area", minZoom: 7 },
];

/**
 * Encuadre inicial (y el de "Ver la región"): de Goya a Paso de los Libres,
 * con Curuzú Cuatiá abajo, para ver lo que hay alrededor. [sur-oeste, nor-este]
 */
export const MAP_FRAME: [[number, number], [number, number]] = [
  [-29.99, -59.36],
  [-28.95, -56.09],
];
