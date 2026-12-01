import type { Producto } from "~/lib/db/productos";

/**
 * Productos que son el mismo con distinto relleno: en la carta cada sabor es
 * su ficha (con su precio y su línea en el pedido y en la hoja de
 * producción), pero en la web se enseñan en una sola tarjeta con una foto y
 * un selector de sabor. Mil fotos iguales una detrás de otra no ayudan a
 * elegir.
 *
 * Agrupar es solo cosa de la vista: al carrito entra el producto del sabor
 * elegido, igual que si se hubiera pulsado su propia tarjeta.
 */
export const GRUPOS_SABOR = {
  // Una tarjeta con relleno y tamaño (1-12-2026).
  roscones: {
    titulo: "Roscón de Reyes Artesano San Lorenzo",
    singular: "Roscón de Reyes Artesano San Lorenzo",
    variedades: "rellenos",
  },
  empanadas: { titulo: "Empanadas", singular: "Empanada" },
  supremas: { titulo: "Supremas", singular: "Suprema" },
  // Las quiches no: van cada una en su tarjeta, como las tartas (7-10-2026).
  "las-lorenzas": {
    titulo: "Mini Croissants Dulces",
    singular: "Mini croissants",
  },
  "las-lorenzas-salado": {
    titulo: "Mini Croissants Salados",
    singular: "Mini croissants",
  },
} as const;

export type SeccionConSabores = keyof typeof GRUPOS_SABOR;

export type ElementoCatalogo =
  | { tipo: "producto"; producto: Producto }
  | {
      tipo: "sabores";
      seccion: SeccionConSabores;
      titulo: string;
      singular: string;
      /** «5 sabores», «5 rellenos»: cómo se cuentan en la tarjeta. */
      variedades?: string;
      sabores: Producto[];
    };

const esSeccionConSabores = (s: string | null): s is SeccionConSabores =>
  s !== null && Object.hasOwn(GRUPOS_SABOR, s);

/**
 * Un surtido no es un sabor más: mezcla varios y tiene su propio precio, así
 * que se queda en su tarjeta aunque comparta sección.
 */
const esSurtido = (p: Producto) => /^surtido\b/i.test(p.name);

/** La sección por la que se agrupa este producto, o null si va suelto. */
const grupoDe = (p: Producto): SeccionConSabores | null =>
  esSeccionConSabores(p.seccion) && !esSurtido(p) ? p.seccion : null;

/**
 * Junta los sabores de cada grupo en un elemento, que ocupa el sitio del
 * primero de ellos: el orden de la carta se mantiene. Con un solo sabor no
 * hay nada que elegir y se queda como tarjeta normal.
 */
export function agruparSabores(productos: Producto[]): ElementoCatalogo[] {
  const porSeccion = new Map<SeccionConSabores, Producto[]>();
  for (const p of productos) {
    const g = grupoDe(p);
    if (g) porSeccion.set(g, [...(porSeccion.get(g) ?? []), p]);
  }

  const salida: ElementoCatalogo[] = [];
  const yaPuestos = new Set<SeccionConSabores>();
  for (const p of productos) {
    const seccion = grupoDe(p);
    const sabores = seccion ? porSeccion.get(seccion)! : [];
    if (!seccion || sabores.length < 2) {
      salida.push({ tipo: "producto", producto: p });
      continue;
    }
    if (yaPuestos.has(seccion)) continue;
    yaPuestos.add(seccion);
    salida.push({
      tipo: "sabores",
      seccion,
      ...GRUPOS_SABOR[seccion],
      sabores,
    });
  }
  return salida;
}

/**
 * Secciones cuyas fichas se llaman solo por el sabor («De Carne»,
 * «Carbonara»): fuera de su tarjeta, el nombre solo no dice qué es.
 */
const PREFIJO_SABOR: Record<string, string> = {
  ...Object.fromEntries(
    Object.entries(GRUPOS_SABOR).map(([s, g]) => [s, g.singular]),
  ),
  quiches: "Quiche",
};

/**
 * El nombre con lo que es delante, para listas donde la ficha sale suelta
 * (los desplegables del panel): «Empanada · De Carne», «Quiche · Carbonara».
 */
export function nombreCompleto(p: {
  name: string;
  seccion: string | null;
}): string {
  const prefijo = p.seccion ? PREFIJO_SABOR[p.seccion] : undefined;
  return prefijo ? `${prefijo} · ${p.name}` : p.name;
}
