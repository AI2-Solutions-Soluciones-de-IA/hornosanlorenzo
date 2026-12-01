export type CartItem = {
  slug: string;
  name: string;
  variantId?: string;
  variantLabel?: string;
  /** Solo packs: hueco → slug elegido. */
  opciones?: Record<string, string>;
  /** Solo packs: la foto ya subida. */
  fotoUrl?: string;
  /** Solo packs: lo que lleva, ya en texto, para enseñarlo en el carrito. */
  detalle?: string[];
  qty: number;
  unitPriceCents: number;
};

export type Cart = {
  items: CartItem[];
  updatedAt: string;
};

import { unidadesLibres, limiteUnidadesCopy } from "~/lib/limites-pedido";

const STORAGE_KEY = "hsl-cart-v1";
const CART_EVENT = "hsl-cart-update";

const isBrowser = typeof window !== "undefined";

function emptyCart(): Cart {
  return { items: [], updatedAt: new Date().toISOString() };
}

function esOpciones(o: unknown): o is Record<string, string> {
  return (
    typeof o === "object" &&
    o !== null &&
    !Array.isArray(o) &&
    Object.values(o).every((v) => typeof v === "string")
  );
}

export function loadCart(): Cart {
  if (!isBrowser) return emptyCart();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyCart();
    const parsed = JSON.parse(raw) as Cart;
    if (!Array.isArray(parsed.items)) return emptyCart();
    // El almacenamiento del navegador lo puede manipular cualquiera: lo que
    // no tenga la forma esperada se quita, sin tirar la línea entera.
    const items: CartItem[] = [];
    for (const i of parsed.items) {
      if (
        !i ||
        typeof i.slug !== "string" ||
        typeof i.qty !== "number" ||
        !(i.qty > 0) ||
        typeof i.unitPriceCents !== "number" ||
        !(i.unitPriceCents > 0)
      )
        continue;
      // Un pack con opciones que no son un objeto plano de strings no es
      // arreglable (no sabemos qué eligió) y el checkout lo rechazaría igual.
      if (i.opciones !== undefined && !esOpciones(i.opciones)) continue;
      if (
        i.detalle !== undefined &&
        !(Array.isArray(i.detalle) && i.detalle.every((d) => typeof d === "string"))
      )
        delete i.detalle;
      if (i.fotoUrl !== undefined && typeof i.fotoUrl !== "string") delete i.fotoUrl;
      items.push(i);
    }
    parsed.items = items;
    return parsed;
  } catch {
    return emptyCart();
  }
}

function saveCart(cart: Cart): void {
  if (!isBrowser) return;
  cart.updatedAt = new Date().toISOString();
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: cart }));
}

/**
 * Identidad de una línea: dos packs iguales con sabores distintos son dos
 * líneas. Las claves de `opciones` se ordenan para que el orden en que se
 * eligieron no cree líneas duplicadas.
 */
export function claveLinea(
  i: Pick<CartItem, "slug" | "variantId" | "opciones" | "fotoUrl">,
): string {
  const opciones = i.opciones
    ? Object.keys(i.opciones)
        .sort()
        .map((k) => [k, i.opciones![k]])
    : null;
  return JSON.stringify([i.slug, i.variantId ?? null, opciones, i.fotoUrl ?? null]);
}

export function addItem(item: Omit<CartItem, "qty"> & { qty?: number }): Cart {
  const cart = loadCart();
  // Lo que no quepa en el límite por producto se queda fuera: quien llama
  // mira `unidadesLibres` antes para avisar.
  const qty = Math.min(item.qty ?? 1, unidadesLibres(cart.items, item.slug));
  if (qty <= 0) return cart;
  const existing = cart.items.find((i) => claveLinea(i) === claveLinea(item));
  if (existing) {
    existing.qty += qty;
  } else {
    cart.items.push({ ...item, qty });
  }
  saveCart(cart);
  return cart;
}

/**
 * Añade respetando el límite por producto y devuelve qué decirle al cliente:
 * si cupo todo, el «Añadido» de siempre; si no, cuántas entraron y por qué.
 */
export function anadirConAviso(
  item: Omit<CartItem, "qty"> & { qty?: number },
  etiqueta: string,
): { mensaje: string; aviso: boolean } {
  const pedidas = item.qty ?? 1;
  const libres = unidadesLibres(loadCart().items, item.slug);
  if (libres === 0) return { mensaje: limiteUnidadesCopy(item.slug), aviso: true };
  addItem(item);
  if (pedidas > libres)
    return {
      mensaje: `Añadidas ${libres} — ${etiqueta}. ${limiteUnidadesCopy(item.slug)}`,
      aviso: true,
    };
  return { mensaje: `Añadido — ${etiqueta}`, aviso: false };
}

export function updateQty(clave: string, qty: number): Cart {
  const cart = loadCart();
  const item = cart.items.find((i) => claveLinea(i) === clave);
  if (!item) return cart;
  if (qty <= 0) {
    cart.items = cart.items.filter((i) => claveLinea(i) !== clave);
  } else {
    // Las demás líneas del mismo producto también cuentan para el límite.
    item.qty = Math.min(qty, item.qty + unidadesLibres(cart.items, item.slug));
  }
  saveCart(cart);
  return cart;
}

export function removeItem(clave: string): Cart {
  return updateQty(clave, 0);
}

export function clearCart(): Cart {
  const cart = emptyCart();
  saveCart(cart);
  return cart;
}

export function totalCents(cart: Cart): number {
  return cart.items.reduce((sum, i) => sum + i.unitPriceCents * i.qty, 0);
}

export function totalQty(cart: Cart): number {
  return cart.items.reduce((sum, i) => sum + i.qty, 0);
}

export const CART_UPDATE_EVENT = CART_EVENT;
