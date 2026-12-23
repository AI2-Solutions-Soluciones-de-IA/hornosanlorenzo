/**
 * Reglas de entrega.
 *
 *   Envío a domicilio y recogida en tienda — siempre con un día de
 *   antelación: para mañana, hasta la hora límite de hoy; después, pasado
 *   mañana. Domicilio, las 18:00 (sábados, domingos y festivos, las 13:00); recogida, la de la tienda (5-11-2026):
 *   Alcobendas, las 18:00 (sábados, domingos y festivos, las 13:00); Pozuelo, las 17:00 (sábados, domingos y festivos, las 13:00).
 *   Nada para el mismo día por la web (14-10-2026): quien lo necesite llama.
 *   Alcobendas abre también los domingos; sábados, domingos y festivos
 *   cierra a las 14:30, así que ese día solo hay mañana.
 *
 *   Cualquier modalidad — desde 250 € el obrador necesita dos días.
 */

import { stores } from "~/data/stores";

export type DeliveryMode = "domicilio" | "recogida";

/**
 * Hora límite para que el pedido sea para mañana: la del reparto, y la de la
 * recogida mientras no hay tienda elegida (la más permisiva).
 */
export const CUTOFF_HOUR = 18;

/** La del reparto en pedidos hechos en sábado, domingo o festivo (24-11-2026). */
export const CUTOFF_HOUR_REDUCIDO = 13;

/**
 * Días en que la recogida en tienda (las dos) cierra antes los pedidos para
 * mañana: fecha del pedido (hora de Madrid) → hora límite. El 23-12-2026,
 * hasta las 15:00 para el 24.
 */
export const HORA_LIMITE_RECOGIDA_ESPECIAL: ReadonlyMap<string, number> = new Map([
  ["2026-12-23", 15],
]);

/** Desde este importe el obrador necesita dos días: no vale el día siguiente. */
export const DOS_DIAS_DESDE_CENTS = 25_000;

export const DOS_DIAS_COPY =
  "Los pedidos desde 250 € necesitan dos días de preparación.";

/**
 * Textos de cada modalidad, del cliente (14-10-2026). En el pedido salen
 * una sola vez: al elegir la modalidad solo se ven los nombres y
 * `ANTELACION_COPY`; el texto de la elegida va encima del calendario.
 */
export const MODE_COPY: Record<DeliveryMode, { label: string; body: string }> =
  {
    domicilio: {
      label: "Envío a domicilio",
      body: "De lunes a sábado laborables, de 9:00 a 14:30 (para estimar una franja horaria según tu zona, llámanos y consulta). Pedido mínimo de 25 € de lunes a jueves; viernes, sábados y vísperas de festivo, de 35 €. En Navidad, 40 € los días 23 y 30 de diciembre y 60 € los días 24 y 31; en Reyes, 60 € el 4 de enero y 80 € el 5. Servimos en Madrid capital, Alcobendas, San Sebastián de los Reyes, Tres Cantos y Pozuelo. Otras zonas, consultar.",
    },
    recogida: {
      label: "Recogida en tienda",
      body: "En el obrador central de Alcobendas, de lunes a viernes de 9:30 a 19:30 ininterrumpido; sábados, domingos y festivos, de 9:30 a 14:30. En la pastelería de Pozuelo, de lunes a viernes de 9:30 a 20:30; sábados, de 10:00 a 15:00 y de 17:00 a 20:30; domingos y festivos, de 10:00 a 15:00. El 25 de diciembre y el 1 de enero no hay recogidas.",
    },
  };

/**
 * El reparto en tres cajas, para /tiendas (19-10-2026). Es `MODE_COPY.domicilio`
 * resumido: si cambian las condiciones, cambian en los dos sitios.
 */
export const REPARTO_RESUMEN = [
  {
    titulo: "Horario",
    dato: "De lunes a sábado",
    texto: "De 9:00 a 14:30, días laborables.",
  },
  {
    titulo: "Pedido mínimo",
    dato: "25 € · 35 €",
    texto:
      "25 € de lunes a jueves; 35 € viernes, sábados y vísperas de festivo. En Navidad y Reyes: 40 € el 23 y el 30 de diciembre; 60 € el 24, el 31 y el 4 de enero; 80 € el 5 de enero.",
  },
  {
    titulo: "Zonas",
    dato: "5 zonas",
    texto:
      "Madrid capital, Alcobendas, San Sebastián de los Reyes, Tres Cantos y Pozuelo. Otras zonas, consultarlo.",
  },
] as const;

/** Va debajo de las dos modalidades, antes de elegir. */
export const ANTELACION_COPY =
  "En ambos casos, los pedidos deben hacerse como mínimo con un día de antelación: a domicilio, antes de las 18:00 del día anterior; para recoger, antes de las 18:00 en Alcobendas y de las 17:00 en Pozuelo. Los sábados, domingos y festivos, tanto a domicilio como en las dos tiendas, antes de las 13:00. Si no te deja seleccionar el día, no dudes en llamarnos para consultar.";

/**
 * El envío a domicilio no se elige por franja: el reparto propio sale por la
 * mañana y entrega antes del cierre del mediodía. Solo la recogida en tienda
 * ofrece mañana o tarde.
 */
/**
 * Códigos postales a los que llega el reparto propio.
 *
 * Madrid capital son los CP que existen de verdad (28001–28055), no todo el
 * prefijo 280xx: 28056–28099 son apartados de correos y códigos
 * administrativos, no direcciones a las que se pueda repartir.
 *
 * **Los rangos los tomé de fuentes públicas, no del cliente**, así que hay
 * que validarlos con el obrador antes de cobrar (ver tasks/todo.md).
 */
const CP_RANGOS: readonly {
  desde: number;
  hasta: number;
  municipio: string;
}[] = [
  { desde: 28001, hasta: 28055, municipio: "Madrid capital" },
  { desde: 28100, hasta: 28109, municipio: "Alcobendas" },
  { desde: 28220, hasta: 28224, municipio: "Pozuelo de Alarcón" },
  { desde: 28700, hasta: 28709, municipio: "San Sebastián de los Reyes" },
  { desde: 28760, hasta: 28760, municipio: "Tres Cantos" },
];

/** El CP es de reparto. Espera cinco dígitos; cualquier otra cosa es `false`. */
export const admiteCP = (cp: string): boolean => {
  if (!/^\d{5}$/.test(cp)) return false;
  const n = Number(cp);
  return CP_RANGOS.some((r) => n >= r.desde && n <= r.hasta);
};

/** Municipio de un CP de reparto, para confirmarle al cliente dónde entrega. */
export const municipioDeCP = (cp: string): string | null => {
  if (!/^\d{5}$/.test(cp)) return null;
  const n = Number(cp);
  return CP_RANGOS.find((r) => n >= r.desde && n <= r.hasta)?.municipio ?? null;
};

/**
 * Teléfono de contacto del pedido. Se admite escribirlo con espacios, puntos
 * o guiones, y con prefijo +34: lo que importa es que queden nueve dígitos
 * españoles, que es con lo que el obrador puede llamar.
 */
export const normalizaTelefono = (tel: string): string => {
  const digitos = tel.replace(/\D/g, "");
  return digitos.startsWith("34") && digitos.length === 11
    ? digitos.slice(2)
    : digitos;
};

export const esTelefonoValido = (tel: string): boolean =>
  /^[6789]\d{8}$/.test(normalizaTelefono(tel));

/**
 * Nombre y apellidos del pedido (obligatorio desde el 12-11-2026): «Ana» no
 * basta, «Ana López» sí. La misma regla en el formulario y en el servidor.
 */
export const tieneNombreYApellido = (nombre: string): boolean =>
  /\S+\s+\S+/.test(nombre.trim());

/** Municipios a los que llega el reparto propio. */
export const ZONA_REPARTO = [
  "Madrid capital",
  "Alcobendas",
  "San Sebastián de los Reyes",
  "Tres Cantos",
  "Pozuelo de Alarcón",
] as const;

export const ZONA_REPARTO_COPY = `Solo enviamos a ${ZONA_REPARTO.slice(0, -1).join(", ")} y ${ZONA_REPARTO.at(-1)}.`;

export const ENTREGA_DOMICILIO_COPY = "Entrega antes de las 14:30h";

/**
 * Día sin servicio. El reparto propio no sale los domingos; la recogida
 * depende de la tienda (Alcobendas abre también el domingo). Sin tienda
 * conocida, el domingo se da por cerrado.
 */
export const isClosed = (
  date: Date,
  { mode, storeId }: { mode?: DeliveryMode | null; storeId?: string } = {},
): boolean => {
  // Días sin nada: ni reparto ni recogida en ninguna tienda (10-12-2026).
  if (DIAS_CERRADO.has(toISO(date))) return true;
  if (mode === "recogida") {
    const tienda = stores.find((s) => s.id === storeId);
    if (tienda) return !tienda.diasRecogida.includes(date.getDay());
  }
  // El reparto es de lunes a sábado laborables: tampoco sale en festivo
  // (3-12-2026), salvo los que el obrador abre (`REPARTO_EN_FESTIVO`).
  if (mode === "domicilio") {
    const iso = toISO(date);
    if (FESTIVOS.has(iso) && !REPARTO_EN_FESTIVO.has(iso)) return true;
  }
  return date.getDay() === 0;
};

export const toISO = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const fromISO = (iso: string): Date => new Date(`${iso}T00:00:00`);

const addDays = (date: Date, days: number): Date => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

/** Lo que condiciona el primer día disponible, además de la modalidad. */
export type PlazoOpts = {
  /** Subtotal del pedido: desde 250 € hacen falta dos días. */
  subtotalCents?: number;
  /** Solo en recogida: los días y franjas dependen de la tienda. */
  storeId?: string;
};

/**
 * La hora de Madrid como fecha local: el servidor corre en UTC y el plazo se
 * cuenta con el reloj de las tiendas. En un navegador de España no cambia nada.
 */
export function horaDeMadrid(now: Date): Date {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Madrid",
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(now)
      .map((x) => [x.type, Number(x.value)]),
  );
  return new Date(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

/** Hasta qué hora de `now` (ya en hora de Madrid) el pedido es para mañana. */
export function horaLimite(
  mode: DeliveryMode,
  now: Date,
  storeId?: string,
): number {
  // Sábado, domingo o festivo (festivos desde el 24-11-2026).
  const diaReducido =
    now.getDay() === 0 || now.getDay() === 6 || FESTIVOS.has(toISO(now));
  if (mode === "domicilio")
    return diaReducido ? CUTOFF_HOUR_REDUCIDO : CUTOFF_HOUR;
  const tienda = stores.find((s) => s.id === storeId);
  // Recogida sin tienda elegida: la más permisiva, para abrir el calendario.
  if (!tienda) return CUTOFF_HOUR;
  const especial = HORA_LIMITE_RECOGIDA_ESPECIAL.get(toISO(now));
  if (especial !== undefined) return especial;
  return (
    (diaReducido ? tienda.horaLimitePedidoFinDeSemana : undefined) ??
    tienda.horaLimitePedido
  );
}

/**
 * Primer día que se puede elegir: mañana si aún no es la hora límite
 * (`horaLimite`); si no, pasado. Un pedido de 250 € o más no baja de dos días.
 */
export function earliestDate(
  mode: DeliveryMode,
  ahora: Date = new Date(),
  { subtotalCents = 0, storeId }: PlazoOpts = {},
): string {
  const now = horaDeMadrid(ahora);
  let dias = now.getHours() < horaLimite(mode, now, storeId) ? 1 : 2;

  if (subtotalCents >= DOS_DIAS_DESDE_CENTS) dias = Math.max(dias, 2);

  // Se salta lo cerrado y, en recogida, los días sin ninguna franja posible.
  let d = addDays(now, dias);
  while (
    isClosed(d, { mode, storeId }) ||
    (mode === "recogida" &&
      franjasRecogida(storeId, toISO(d), now).length === 0)
  ) {
    d = addDays(d, 1);
  }
  return toISO(d);
}

export type Franja = "morning" | "afternoon";

/** Sábado, domingo o festivo: los días en que la tienda cierra antes. */
export const esDiaReducido = (dateISO: string): boolean => {
  const dia = fromISO(dateISO).getDay();
  return dia === 0 || dia === 6 || FESTIVOS.has(dateISO);
};

/**
 * Franjas en que se puede recoger ese día en esa tienda.
 *
 * Con horario reducido (Alcobendas cierra a las 14:30 en fin de semana y
 * festivo; Pozuelo, a las 15:00 en domingo y festivo) solo hay mañana.
 *
 * `now` ya no cuenta (no hay recogida para el mismo día): se mantiene en la
 * firma para no tocar a quien la llama.
 */
export function franjasRecogida(
  storeId: string | undefined,
  dateISO: string,
  _now: Date = new Date(),
): Franja[] {
  const tienda = stores.find((s) => s.id === storeId);
  const reducido =
    (tienda?.pickupUntilReducido && esDiaReducido(dateISO)) ||
    (tienda?.cierreFestivo &&
      (FESTIVOS.has(dateISO) || fromISO(dateISO).getDay() === 0));
  return reducido ? ["morning"] : ["morning", "afternoon"];
}

/** El calendario abre con la opción más permisiva: la recogida. */
export function earliestSelectableDate(now: Date = new Date()): string {
  return earliestDate("recogida", now);
}

/* -------------------------------------------------------------------------
 * Reglas comerciales del reparto.
 * El envío sigue siendo gratuito. El pedido mínimo del reparto a domicilio
 * depende del día de entrega: 25 € de lunes a jueves; 35 € los viernes, los
 * sábados y las vísperas de festivo.
 * ---------------------------------------------------------------------- */

/** Coste del reparto a domicilio, en céntimos. 0 = gratuito. */
export const SHIPPING_CENTS = 0;

/** Importe a partir del cual el reparto sale gratis. null = tarifa siempre igual. */
export const FREE_SHIPPING_FROM_CENTS: number | null = null;

/** Pedido mínimo del reparto a domicilio de lunes a jueves, en céntimos. */
export const MIN_ORDER_CENTS = 2_500;

/** Pedido mínimo del reparto los viernes, sábados y vísperas de festivo. */
export const MIN_ORDER_ALTO_CENTS = 3_500;

export const MIN_ORDER_COPY =
  "Pedido mínimo a domicilio: 25 € de lunes a jueves; 35 € viernes, sábados y vísperas de festivo. En Navidad y Reyes hay días con mínimo propio.";

/**
 * Navidad y Reyes (2-12-2026): días de reparto con su propio mínimo, que
 * manda sobre el de lunes a jueves o el de vísperas.
 */
export const MINIMOS_ESPECIALES_CENTS: ReadonlyMap<string, number> = new Map([
  ["2026-12-23", 4_000],
  ["2026-12-24", 6_000],
  ["2026-12-30", 4_000],
  ["2026-12-31", 6_000],
  ["2027-01-04", 6_000],
  ["2027-01-05", 8_000],
]);

/**
 * Días en que los roscones no se reservan para recoger en tienda (ni
 * Alcobendas ni Pozuelo): se venden en el mostrador según llega la gente.
 * El resto de la carta, sí; y a domicilio, también.
 */
export const DIAS_SIN_ROSCONES_RECOGIDA: ReadonlySet<string> = new Set([
  "2027-01-05",
]);

export const rosconesNoSeRecogen = (
  mode: DeliveryMode | null,
  dateISO: string,
): boolean => mode === "recogida" && DIAS_SIN_ROSCONES_RECOGIDA.has(dateISO);

export const SIN_ROSCONES_RECOGIDA_COPY =
  "El 5 de enero no reservamos roscones para recoger en tienda: ese día los vendemos en el mostrador según vais llegando. Puedes reservar cualquier otro producto, o pedir los roscones para otro día o a domicilio.";

/**
 * Festivos de Madrid, en ISO. Solo sirven para saber qué día es víspera.
 *
 * 2026: los doce de la Comunidad (Decreto 75/2025, BOCM 25-9-2025) y los dos
 * locales de Madrid capital (BOCM 12-12-2025), que es donde cae casi todo el
 * reparto. Los locales de Alcobendas, Pozuelo, Sanse y Tres Cantos no están:
 * **falta confirmar con el obrador si también cuentan**.
 * 2027: los doce de la Comunidad (Decreto 82/2026, BOCM 1-10-2026, núm. 234;
 * el 2 de mayo cae en domingo y no se traslada) y los dos locales de Madrid
 * capital, San Isidro y La Almudena (calendario oficial en sede.madrid.es).
 */
export const FESTIVOS: ReadonlySet<string> = new Set([
  "2026-01-01",
  "2026-01-06",
  "2026-04-02",
  "2026-04-03",
  "2026-05-01",
  "2026-05-02",
  "2026-05-15", // San Isidro, local de Madrid
  "2026-08-15",
  "2026-10-12",
  "2026-11-02",
  "2026-11-09", // La Almudena, local de Madrid
  "2026-12-07",
  "2026-12-08",
  "2026-12-25",
  "2027-01-01",
  "2027-01-06",
  "2027-03-19", // San José
  "2027-03-25", // Jueves Santo
  "2027-03-26", // Viernes Santo
  "2027-05-01",
  "2027-05-15", // San Isidro, local de Madrid (sábado)
  "2027-08-16", // traslado de la Asunción (el 15 es domingo)
  "2027-10-12",
  "2027-11-01",
  "2027-11-09", // La Almudena, local de Madrid
  "2027-12-06",
  "2027-12-08",
  "2027-12-25",
]);

/**
 * Días en que no se sirve ningún pedido: ni a domicilio ni para recoger en
 * Alcobendas o Pozuelo (10-12-2026: entró una recogida para el 25).
 */
export const DIAS_CERRADO: ReadonlySet<string> = new Set([
  "2026-12-25",
  "2027-01-01",
]);

/** Festivos en que sí hay reparto a domicilio (3-12-2026: el martes 8). */
export const REPARTO_EN_FESTIVO: ReadonlySet<string> = new Set(["2026-12-08"]);

/** El día siguiente es festivo. */
export const esVisperaDeFestivo = (dateISO: string): boolean =>
  FESTIVOS.has(toISO(addDays(fromISO(dateISO), 1)));

/**
 * Pedido mínimo para una modalidad y un día de entrega. La recogida no tiene
 * mínimo; el reparto sube a 35 € los viernes, sábados y vísperas de festivo,
 * y algunos días de Navidad y Reyes tienen el suyo (`MINIMOS_ESPECIALES_CENTS`).
 */
export function minimoPedidoCents(mode: DeliveryMode, dateISO: string): number {
  if (mode === "recogida") return 0;
  const especial = MINIMOS_ESPECIALES_CENTS.get(dateISO);
  if (especial !== undefined) return especial;
  const dia = fromISO(dateISO).getDay();
  return dia === 5 || dia === 6 || esVisperaDeFestivo(dateISO)
    ? MIN_ORDER_ALTO_CENTS
    : MIN_ORDER_CENTS;
}

/** Lo que cuesta el reparto para un subtotal dado. La recogida nunca cuesta. */
export function shippingCents(
  mode: DeliveryMode,
  subtotalCents: number,
): number {
  if (mode === "recogida") return 0;
  if (
    FREE_SHIPPING_FROM_CENTS !== null &&
    subtotalCents >= FREE_SHIPPING_FROM_CENTS
  ) {
    return 0;
  }
  return SHIPPING_CENTS;
}

/** ¿Llega el pedido al mínimo exigido para su modalidad y día de entrega? */
export function meetsMinimum(
  mode: DeliveryMode,
  subtotalCents: number,
  dateISO: string,
): boolean {
  return subtotalCents >= minimoPedidoCents(mode, dateISO);
}

/** ¿Es una fecha admisible para esta modalidad, importe y tienda? */
export function isDateAllowed(
  mode: DeliveryMode,
  dateISO: string,
  now: Date = new Date(),
  opts: PlazoOpts = {},
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return false;
  const date = fromISO(dateISO);
  if (Number.isNaN(date.getTime())) return false;
  if (isClosed(date, { mode, storeId: opts.storeId })) return false;
  if (
    mode === "recogida" &&
    franjasRecogida(opts.storeId, dateISO, now).length === 0
  ) {
    return false;
  }
  return dateISO >= earliestDate(mode, now, opts);
}
