import { site } from "~/data/site";
import { stores } from "~/data/stores";
import { fromISO, toISO } from "~/lib/entrega";

/**
 * Límites del pedido online. Por encima de ellos el pedido se cierra hablando
 * con la oficina, no por la web. Para cambiarlos basta con tocar las
 * constantes: el carrito, la ficha, el calendario y el servidor leen de aquí.
 */

/** Unidades de un mismo producto (sume las líneas que sume) por pedido. */
export const MAX_UNIDADES_POR_PRODUCTO = 10;

/**
 * Roscones (1-12-2026): 5 por pedido entre todos, sumando rellenos y
 * tamaños. En la web son una sola tarjeta y se cuentan como un producto.
 */
export const MAX_ROSCONES_POR_PEDIDO = 5;
const PREFIJO_ROSCON = "roscon-";
export const esRoscon = (slug: string): boolean =>
  slug.startsWith(PREFIJO_ROSCON);

/**
 * Tamaños de roscón que se ven pero no se pueden pedir (ids de variante,
 * p. ej. "1-4kg"). El de ¼ kg estuvo aquí del 18 al 22-12-2026; vacío,
 * se venden todos.
 */
const TAMANOS_AGOTADOS_ROSCON: ReadonlySet<string> = new Set<string>();

export const tamanoAgotado = (slug: string, variantId?: string): boolean =>
  variantId !== undefined &&
  esRoscon(slug) &&
  TAMANOS_AGOTADOS_ROSCON.has(variantId);

/** Con qué se cuentan las unidades de `slug`: los roscones, todos juntos. */
export const claveLimite = (slug: string): string =>
  esRoscon(slug) ? "roscones" : slug;

/** Unidades de `slug` que caben en un pedido. */
export const maxUnidades = (slug: string): number =>
  esRoscon(slug) ? MAX_ROSCONES_POR_PEDIDO : MAX_UNIDADES_POR_PRODUCTO;

/** Importe máximo de un pedido online, en céntimos. */
export const MAX_IMPORTE_PEDIDO_CENTS = 40_000;

/**
 * Capacidad del obrador: unidades encargadas en total para un mismo día de
 * entrega o recogida, sumando todos los pedidos. Un pack cuenta los
 * productos que lleva (en el límite por producto, en cambio, es uno más).
 * Los festivos no cambian nada: solo cuenta el día de la semana, salvo los
 * días con capacidad propia (`CAPACIDAD_ESPECIAL`).
 */
export const MAX_UNIDADES_DIA = 100;
/** Viernes y sábados (200 desde el 27-11-2026; antes 150 y 100). El domingo, como entre semana. */
export const MAX_UNIDADES_DIA_FIN_DE_SEMANA = 200;

/**
 * Minutos que un pedido a medio pagar guarda su hueco. Stripe no deja que su
 * página de pago caduque antes de 30 minutos: si alguien tarda más que esto y
 * otro cliente necesita el hueco, se le cierra la página de pago.
 */
export const MINUTOS_RESERVA = 15;

/**
 * Navidad y Reyes (2-12-2026): días con capacidad propia, que manda sobre la
 * del día de la semana. El 5 de enero se queda como un martes cualquiera.
 */
export const CAPACIDAD_ESPECIAL: ReadonlyMap<string, number> = new Map([
  ["2026-12-23", 150],
  ["2026-12-24", 250],
  ["2026-12-30", 150],
  ["2026-12-31", 250],
  ["2027-01-04", 250],
]);

export function maxUnidadesDelDia(dateISO: string): number {
  const especial = CAPACIDAD_ESPECIAL.get(dateISO);
  if (especial !== undefined) return especial;
  const dia = fromISO(dateISO).getDay();
  return dia === 5 || dia === 6
    ? MAX_UNIDADES_DIA_FIN_DE_SEMANA
    : MAX_UNIDADES_DIA;
}

/** La oficina es la del obrador central. */
const oficina = stores[0];
export const OFICINA_CONTACTO = {
  phone: oficina.phone,
  phoneDisplay: oficina.phoneDisplay,
  email: site.email,
} as const;

/**
 * Lo que se dice siempre que la web no deja hacer un pedido (6-11-2026):
 * fuera de hora, día lleno o por encima de un límite. Por teléfono a lo
 * mejor sí se puede. Con el teléfono de la tienda si ya se sabe cuál.
 */
const puedesLlamarnos = (
  phoneDisplay: string = OFICINA_CONTACTO.phoneDisplay,
) =>
  `puedes llamarnos al ${phoneDisplay} y comentarnos tu caso para ver si podemos atenderte.`;

export const llamanosCopy = (phoneDisplay?: string): string => {
  const t = puedesLlamarnos(phoneDisplay);
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export const LLAMANOS_COPY = llamanosCopy();

export const LIMITE_UNIDADES_COPY = `Por la web, máximo ${MAX_UNIDADES_POR_PRODUCTO} unidades de un mismo producto por pedido. Si necesitas más, ${puedesLlamarnos()}`;

/** El aviso del límite de unidades que toca a `slug`. */
export const limiteUnidadesCopy = (slug?: string): string =>
  slug && esRoscon(slug)
    ? `Por la web, máximo ${MAX_ROSCONES_POR_PEDIDO} roscones por pedido. Si necesitas más, ${puedesLlamarnos()}`
    : LIMITE_UNIDADES_COPY;

export const LIMITE_IMPORTE_COPY = `El pedido online admite hasta ${MAX_IMPORTE_PEDIDO_CENTS / 100} €. Si necesitas más, ${puedesLlamarnos()}`;

export const DIA_COMPLETO_COPY = `Ese día ya no nos caben más encargos por la web. Elige otro día o, si lo necesitas para ese, ${puedesLlamarnos()}`;

/** Debajo del calendario, cuando hay algún día tachado. */
export const DIAS_TACHADOS_COPY = `Los días tachados ya no tienen hueco para tu pedido por la web. Si lo necesitas para uno de ellos, ${puedesLlamarnos()}`;

type Linea = { slug: string; qty: number };

/**
 * Unidades que ocupan unas líneas en la capacidad del día: una suelta, la
 * suya; un pack, sus piezas por cada pack. Vale para el carrito (desglose en
 * texto, una entrada por pieza) y para el servidor (piezas con su `qty`).
 */
export const unidadesTotales = (
  items: readonly {
    qty: number;
    detalle?: readonly (string | { qty: number })[];
  }[],
): number =>
  items.reduce((n, i) => {
    const porPack = i.detalle?.length
      ? i.detalle.reduce((m, d) => m + (typeof d === "string" ? 1 : d.qty), 0)
      : 1;
    return n + i.qty * porPack;
  }, 0);

/** ¿Cabe un pedido de `unidades` en un día que ya tiene `encargadas`? */
export const cabeEnElDia = (
  dateISO: string,
  encargadas: number,
  unidades: number,
): boolean => encargadas + unidades <= maxUnidadesDelDia(dateISO);

/**
 * Días del rango `desde`–`hasta` (incluidos) en los que ya no cabe un pedido
 * de `unidades`, sabiendo lo encargado en cada uno.
 */
export function diasSinHueco(
  desde: string,
  hasta: string,
  encargadas: ReadonlyMap<string, number>,
  unidades: number,
): string[] {
  const fuera: string[] = [];
  for (let d = fromISO(desde); toISO(d) <= hasta; d.setDate(d.getDate() + 1)) {
    const iso = toISO(d);
    if (!cabeEnElDia(iso, encargadas.get(iso) ?? 0, unidades)) fuera.push(iso);
  }
  return fuera;
}

/**
 * Unidades de cada producto, sumando sus líneas (tamaños, sabores de
 * pack…), por `claveLimite`: los roscones van todos en una.
 */
export function unidadesPorProducto(
  items: readonly Linea[],
): Map<string, number> {
  const m = new Map<string, number>();
  for (const i of items) {
    const k = claveLimite(i.slug);
    m.set(k, (m.get(k) ?? 0) + i.qty);
  }
  return m;
}

/** Unidades ya en el carrito que cuentan para el límite de `slug`. */
export const unidadesUsadas = (items: readonly Linea[], slug: string): number =>
  unidadesPorProducto(items).get(claveLimite(slug)) ?? 0;

/** Cuántas unidades más de `slug` caben antes de llegar al límite. */
export function unidadesLibres(items: readonly Linea[], slug: string): number {
  return Math.max(0, maxUnidades(slug) - unidadesUsadas(items, slug));
}

/** El primer producto que pasa de su límite de unidades, o null. */
export function productoSobreLimite(items: readonly Linea[]): string | null {
  for (const i of items)
    if (unidadesUsadas(items, i.slug) > maxUnidades(i.slug)) return i.slug;
  return null;
}

export const superaImporte = (cents: number): boolean =>
  cents > MAX_IMPORTE_PEDIDO_CENTS;
