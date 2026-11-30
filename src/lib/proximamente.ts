/**
 * «Próximamente» (30-11-2026): los roscones se dieron de alta un día antes
 * de abrir su venta. Se marcan como agotados en el panel (la web y el
 * servidor ya no los dejan comprar) y aquí se cambia el «Agotado hoy» por
 * «Próximamente». Para abrir la venta basta con desmarcar «Agotado».
 *
 * Ojo: mientras esto siga, un roscón agotado de verdad también dirá
 * «Próximamente». Quitar el prefijo de aquí cuando ya estén a la venta.
 */
const PREFIJOS = ["roscon-"];

export const esProximamente = (p: { slug: string; agotado: boolean }): boolean =>
  p.agotado && PREFIJOS.some((pre) => p.slug.startsWith(pre));
