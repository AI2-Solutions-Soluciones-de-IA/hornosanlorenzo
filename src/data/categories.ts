export const categoryIds = [
  // Roscón de Reyes (30-11-2026): gama propia, delante de Dulce.
  "roscones",
  "bolleria",
  "tartas",
  "salado",
  "temporada",
  "sin-alergenos",
  "complementos",
  "decoracion",
  "packs",
] as const;

export type CategoryId = (typeof categoryIds)[number];

export type Category = {
  id: CategoryId;
  label: string;
  short: string;
};

export const categories: readonly Category[] = [
  { id: "roscones", label: "Roscones", short: "Roscón de Reyes Artesano San Lorenzo" },
  {
    id: "bolleria",
    label: "Bollería",
    short: "Croissants, napolitanas, suizos",
  },
  { id: "tartas", label: "Tartas", short: "Para celebrar o capricho diario" },
  { id: "salado", label: "Salado", short: "Empanadas, quiches, hojaldres" },
  { id: "temporada", label: "Temporada", short: "Roscón, torrijas, panettone" },
  { id: "sin-alergenos", label: "Sin alérgenos", short: "Dulce y salado sin alérgenos" },
  // Pan del día para acompañar el pedido (11-11-2026). Se llamó
  // «Complementos» hasta el 12-11-2026: el id se queda, la etiqueta es «Pan».
  { id: "complementos", label: "Pan", short: "Pan del obrador para acompañar" },
  // Figuras y velas para la tarta (12-11-2026). Para el cliente es
  // «Complementos»; el id `complementos` ya lo tenía el pan.
  { id: "decoracion", label: "Complementos", short: "Figuras y velas para la tarta" },
  {
    id: "packs",
    label: "Packs",
    short: "Ocasiones resueltas, con precio cerrado",
  },
] as const;

export const categoryById = (id: CategoryId): Category =>
  categories.find((c) => c.id === id)!;

export const isCategoryId = (value: string | null): value is CategoryId =>
  value !== null && (categoryIds as readonly string[]).includes(value);

/**
 * Agrupación comercial del brief: Dulce · Salado · Sin alérgenos · Packs, y
 * Pan desde el 11-11-2026 (id `complementos`, su primer nombre).
 * Se superpone a las categorías del catálogo sin sustituirlas.
 */
export const grupoIds = ["roscones", "dulce", "salado", "sin-alergenos", "complementos", "decoracion", "packs"] as const;

export type GrupoId = (typeof grupoIds)[number];

export const grupoCategories: Record<GrupoId, readonly CategoryId[]> = {
  roscones: ["roscones"],
  dulce: ["bolleria", "tartas", "temporada"],
  salado: ["salado"],
  "sin-alergenos": ["sin-alergenos"],
  complementos: ["complementos"],
  decoracion: ["decoracion"],
  packs: ["packs"],
};

export const grupoLabel: Record<GrupoId, string> = {
  roscones: "Roscones",
  dulce: "Dulce",
  salado: "Salado",
  "sin-alergenos": "Sin alérgenos",
  complementos: "Pan",
  decoracion: "Complementos",
  packs: "Packs",
};

/** El grupo comercial al que pertenece una categoría del catálogo. */
export const grupoOfCategory = (cat: CategoryId): GrupoId | null =>
  (grupoIds.find((g) => grupoCategories[g].includes(cat)) as GrupoId) ?? null;

export const isGrupoId = (value: string | null): value is GrupoId =>
  value !== null && (grupoIds as readonly string[]).includes(value);
