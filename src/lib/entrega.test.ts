import { describe, expect, it } from "vitest";
import {
  admiteCP,
  earliestDate,
  esTelefonoValido,
  franjasRecogida,
  isClosed,
  isDateAllowed,
  meetsMinimum,
  minimoPedidoCents,
} from "~/lib/entrega";

describe("esTelefonoValido", () => {
  it("acepta un móvil con espacios y con prefijo", () => {
    expect(esTelefonoValido("666 12 34 56")).toBe(true);
    expect(esTelefonoValido("+34 666123456")).toBe(true);
  });

  it("acepta un fijo de Madrid", () => {
    expect(esTelefonoValido("916613932")).toBe(true);
  });

  it("rechaza lo que no son nueve dígitos españoles", () => {
    expect(esTelefonoValido("12345")).toBe(false);
    expect(esTelefonoValido("1234567890")).toBe(false);
  });
});

describe("admiteCP", () => {
  it("acepta la zona de reparto", () => {
    expect(admiteCP("28001")).toBe(true);
    expect(admiteCP("28760")).toBe(true);
  });

  it("rechaza fuera de zona y formatos malos", () => {
    expect(admiteCP("08001")).toBe(false);
    expect(admiteCP("28056")).toBe(false);
    expect(admiteCP("2800")).toBe(false);
  });
});

describe("minimoPedidoCents", () => {
  it("la recogida no tiene mínimo", () => {
    expect(minimoPedidoCents("recogida", "2026-10-02")).toBe(0);
  });

  it("25 € de lunes a jueves", () => {
    // Semana del 28-9-2026: lunes a jueves, sin festivos al día siguiente.
    for (const iso of [
      "2026-09-28",
      "2026-09-29",
      "2026-09-30",
      "2026-10-01",
    ]) {
      expect(minimoPedidoCents("domicilio", iso)).toBe(2500);
    }
  });

  it("35 € viernes y sábado", () => {
    expect(minimoPedidoCents("domicilio", "2026-10-02")).toBe(3500);
    expect(minimoPedidoCents("domicilio", "2026-10-03")).toBe(3500);
  });

  it("35 € la víspera de un festivo entre semana", () => {
    // Lunes 7 de diciembre es festivo: el martes 8 también, y el 7 es su víspera.
    expect(minimoPedidoCents("domicilio", "2026-12-07")).toBe(3500);
    // Jueves 18 de marzo de 2027, víspera de San José.
    expect(minimoPedidoCents("domicilio", "2027-03-18")).toBe(3500);
    // Miércoles 24 de marzo de 2027, víspera de Jueves Santo. (El 24 y el 31
    // de diciembre tienen su propio mínimo: ver «Navidad y Reyes».)
    expect(minimoPedidoCents("domicilio", "2027-03-24")).toBe(3500);
    // Miércoles 9 de diciembre, día corriente después del puente.
    expect(minimoPedidoCents("domicilio", "2026-12-09")).toBe(2500);
  });
});

describe("meetsMinimum", () => {
  it("compara con el mínimo del día de entrega", () => {
    expect(meetsMinimum("domicilio", 2500, "2026-09-29")).toBe(true);
    expect(meetsMinimum("domicilio", 2499, "2026-09-29")).toBe(false);
    expect(meetsMinimum("domicilio", 3000, "2026-10-02")).toBe(false);
    expect(meetsMinimum("recogida", 100, "2026-10-02")).toBe(true);
  });
});

describe("recogida en fin de semana y festivo", () => {
  const JUEVES = new Date("2026-10-01T10:00:00");

  it("Alcobendas: sábado, domingo y festivo solo de mañana", () => {
    expect(franjasRecogida("alcobendas", "2026-10-03", JUEVES)).toEqual([
      "morning",
    ]);
    expect(franjasRecogida("alcobendas", "2026-10-04", JUEVES)).toEqual([
      "morning",
    ]);
    // Lunes 12 de octubre, festivo.
    expect(franjasRecogida("alcobendas", "2026-10-12", JUEVES)).toEqual([
      "morning",
    ]);
    expect(franjasRecogida("alcobendas", "2026-10-05", JUEVES)).toEqual([
      "morning",
      "afternoon",
    ]);
  });

  it("Pozuelo no cambia: mañana y tarde también el sábado", () => {
    expect(franjasRecogida("pozuelo", "2026-10-03", JUEVES)).toEqual([
      "morning",
      "afternoon",
    ]);
  });

  it("Pozuelo, festivo entre semana: solo de mañana (cierra a las 15:00)", () => {
    // Lunes 12 de octubre, festivo.
    expect(franjasRecogida("pozuelo", "2026-10-12", JUEVES)).toEqual([
      "morning",
    ]);
    // Un lunes normal sigue con las dos franjas.
    expect(franjasRecogida("pozuelo", "2026-10-05", JUEVES)).toEqual([
      "morning",
      "afternoon",
    ]);
  });

  it("el domingo se recoge en las dos tiendas, pero no hay reparto", () => {
    const domingo = new Date("2026-10-04T00:00:00");
    expect(isClosed(domingo, { mode: "recogida", storeId: "alcobendas" })).toBe(
      false,
    );
    expect(isClosed(domingo, { mode: "recogida", storeId: "pozuelo" })).toBe(
      false,
    );
    expect(isClosed(domingo, { mode: "domicilio" })).toBe(true);
    expect(
      isDateAllowed("recogida", "2026-10-04", JUEVES, {
        storeId: "alcobendas",
      }),
    ).toBe(true);
  });

  it("el sábado no hay recogida para el mismo día en Alcobendas", () => {
    const sabado = new Date("2026-10-03T10:00:00");
    expect(earliestDate("recogida", sabado, { storeId: "alcobendas" })).toBe(
      "2026-10-04",
    );
    expect(
      isDateAllowed("recogida", "2026-10-03", sabado, {
        storeId: "alcobendas",
      }),
    ).toBe(false);
  });
});

describe("plazo: un día de antelación, hasta las 18:00 (14-10-2026)", () => {
  // Martes 29-9-2026.
  it("recogida: nunca para el mismo día, ni en Alcobendas por la mañana", () => {
    const opts = { storeId: "alcobendas" };
    const manana = new Date("2026-09-29T09:00:00");
    expect(earliestDate("recogida", manana, opts)).toBe("2026-09-30");
    expect(isDateAllowed("recogida", "2026-09-29", manana, opts)).toBe(false);
  });

  it("Alcobendas: para mañana hasta las 17:59; desde las 18:00, pasado", () => {
    const storeId = "alcobendas";
    expect(
      earliestDate("recogida", new Date("2026-09-29T17:59:00"), { storeId }),
    ).toBe("2026-09-30");
    expect(
      earliestDate("recogida", new Date("2026-09-29T18:00:00"), { storeId }),
    ).toBe("2026-10-01");
  });

  it("Alcobendas, sábados y domingos: hasta las 13:00", () => {
    const storeId = "alcobendas";
    // Sábado 3-10 y domingo 4-10.
    expect(earliestDate("recogida", new Date("2026-10-03T12:59:00"), { storeId })).toBe("2026-10-04");
    expect(earliestDate("recogida", new Date("2026-10-03T13:00:00"), { storeId })).toBe("2026-10-05");
    expect(earliestDate("recogida", new Date("2026-10-04T12:59:00"), { storeId })).toBe("2026-10-05");
    expect(earliestDate("recogida", new Date("2026-10-04T13:00:00"), { storeId })).toBe("2026-10-06");
  });

  it("Pozuelo: para mañana hasta las 16:59; desde las 17:00, pasado", () => {
    const storeId = "pozuelo";
    expect(earliestDate("recogida", new Date("2026-09-29T16:59:00"), { storeId })).toBe("2026-09-30");
    expect(earliestDate("recogida", new Date("2026-09-29T17:00:00"), { storeId })).toBe("2026-10-01");
  });

  it("domicilio: sábados, domingos y festivos, hasta las 13:00", () => {
    // Domingo 4-10: antes de las 13:00 vale el lunes; desde las 13:00, el martes.
    expect(earliestDate("domicilio", new Date("2026-10-04T12:59:00"))).toBe("2026-10-05");
    expect(earliestDate("domicilio", new Date("2026-10-04T13:00:00"))).toBe("2026-10-06");
    // Martes 8-12-2026, festivo.
    expect(earliestDate("domicilio", new Date("2026-12-08T12:59:00"))).toBe("2026-12-09");
    expect(earliestDate("domicilio", new Date("2026-12-08T13:00:00"))).toBe("2026-12-10");
  });

  it("festivo entre semana: hasta las 13:00 en las dos tiendas", () => {
    // Martes 8-12-2026, Inmaculada.
    for (const storeId of ["alcobendas", "pozuelo"]) {
      expect(earliestDate("recogida", new Date("2026-12-08T12:59:00"), { storeId })).toBe("2026-12-09");
      expect(earliestDate("recogida", new Date("2026-12-08T13:00:00"), { storeId })).toBe("2026-12-10");
    }
    // La víspera, un día normal: hasta las 18:00 / 17:00.
    expect(earliestDate("recogida", new Date("2026-12-04T17:30:00"), { storeId: "alcobendas" })).toBe("2026-12-05");
  });

  it("Pozuelo, sábados y domingos: hasta las 13:00", () => {
    const storeId = "pozuelo";
    expect(earliestDate("recogida", new Date("2026-10-03T12:59:00"), { storeId })).toBe("2026-10-04");
    expect(earliestDate("recogida", new Date("2026-10-03T13:00:00"), { storeId })).toBe("2026-10-05");
    // El caso del pedido nº 88: sábado a las 16:05 ya no vale el domingo.
    expect(earliestDate("recogida", new Date("2026-10-03T16:05:00"), { storeId })).toBe("2026-10-05");
    expect(earliestDate("recogida", new Date("2026-10-04T13:00:00"), { storeId })).toBe("2026-10-06");
  });

  it("cuenta la hora de Madrid aunque el reloj del servidor vaya en UTC", () => {
    // 17:30 UTC del martes 29-9 son las 19:30 en Madrid: ya no vale el miércoles.
    expect(earliestDate("domicilio", new Date("2026-09-29T17:30:00Z"))).toBe("2026-10-01");
  });

  it("domicilio: igual, hasta las 18:00", () => {
    expect(earliestDate("domicilio", new Date("2026-09-29T17:59:00"))).toBe(
      "2026-09-30",
    );
    expect(earliestDate("domicilio", new Date("2026-09-29T18:00:00"))).toBe(
      "2026-10-01",
    );
  });

  it("Pozuelo, viernes por la tarde: ya vale el domingo", () => {
    expect(
      earliestDate("recogida", new Date("2026-10-02T18:00:00"), {
        storeId: "pozuelo",
      }),
    ).toBe("2026-10-04");
  });

  it("Pozuelo, domingo: solo de mañana (cierra a las 15:00)", () => {
    expect(
      franjasRecogida("pozuelo", "2026-10-04", new Date("2026-10-01T10:00:00")),
    ).toEqual(["morning"]);
  });
});

describe("festivos de 2027 (Decreto 82/2026)", () => {
  it("las vísperas de San José, Semana Santa y el traslado de agosto suben el mínimo a domicilio", async () => {
    const { esVisperaDeFestivo, minimoPedidoCents } = await import("~/lib/entrega");
    expect(esVisperaDeFestivo("2027-03-18")).toBe(true); // jueves, víspera de San José
    expect(esVisperaDeFestivo("2027-03-24")).toBe(true); // miércoles, víspera de Jueves Santo
    expect(esVisperaDeFestivo("2027-08-15")).toBe(true); // víspera del traslado de la Asunción
    expect(esVisperaDeFestivo("2027-05-01")).toBe(false); // el 2 de mayo no es festivo en 2027
    expect(minimoPedidoCents("domicilio", "2027-03-24")).toBe(3500);
    expect(minimoPedidoCents("domicilio", "2027-03-23")).toBe(2500);
  });
});

describe("Navidad y Reyes (2-12-2026)", () => {
  it("mínimos propios a domicilio", async () => {
    const { minimoPedidoCents } = await import("~/lib/entrega");
    expect(minimoPedidoCents("domicilio", "2026-12-23")).toBe(4_000);
    expect(minimoPedidoCents("domicilio", "2026-12-24")).toBe(6_000);
    expect(minimoPedidoCents("domicilio", "2026-12-30")).toBe(4_000);
    expect(minimoPedidoCents("domicilio", "2026-12-31")).toBe(6_000);
    expect(minimoPedidoCents("domicilio", "2027-01-04")).toBe(6_000);
    expect(minimoPedidoCents("domicilio", "2027-01-05")).toBe(8_000);
    expect(minimoPedidoCents("domicilio", "2026-12-22")).toBe(2_500);
    expect(minimoPedidoCents("recogida", "2026-12-24")).toBe(0);
  });
  it("el 5 de enero los roscones no se recogen, a domicilio sí", async () => {
    const { rosconesNoSeRecogen } = await import("~/lib/entrega");
    expect(rosconesNoSeRecogen("recogida", "2027-01-05")).toBe(true);
    expect(rosconesNoSeRecogen("domicilio", "2027-01-05")).toBe(false);
    expect(rosconesNoSeRecogen("recogida", "2027-01-04")).toBe(false);
  });
});

describe("el reparto no sale en festivo (3-12-2026)", () => {
  it("cierra el 7 y el 25 de diciembre a domicilio, pero no para recoger", async () => {
    const { isClosed, fromISO } = await import("~/lib/entrega");
    for (const d of ["2026-12-07", "2026-12-25", "2027-01-06"])
      expect(isClosed(fromISO(d), { mode: "domicilio" })).toBe(true);
    // El martes 8 el obrador sí reparte.
    expect(isClosed(fromISO("2026-12-08"), { mode: "domicilio" })).toBe(false);
    expect(isClosed(fromISO("2026-12-09"), { mode: "domicilio" })).toBe(false);
    expect(isClosed(fromISO("2026-12-08"), { mode: "recogida", storeId: "alcobendas" })).toBe(false);
  });
});

describe("el 25 de diciembre y el 1 de enero, cerrado (10-12-2026)", () => {
  it("ni reparto ni recogida en ninguna tienda", async () => {
    const { isClosed, isDateAllowed, fromISO } = await import("~/lib/entrega");
    const antes = new Date("2026-12-10T10:00:00");
    for (const d of ["2026-12-25", "2027-01-01"]) {
      expect(isClosed(fromISO(d), { mode: "domicilio" })).toBe(true);
      for (const storeId of ["alcobendas", "pozuelo"]) {
        expect(isClosed(fromISO(d), { mode: "recogida", storeId })).toBe(true);
        expect(isDateAllowed("recogida", d, antes, { storeId })).toBe(false);
      }
    }
    expect(isDateAllowed("recogida", "2026-12-24", antes, { storeId: "alcobendas" })).toBe(true);
    expect(isDateAllowed("recogida", "2026-12-26", antes, { storeId: "pozuelo" })).toBe(true);
  });
});

describe("23-12-2026: pedidos para el 24 hasta las 15:00", () => {
  // 14:59 y 15:00 de Madrid (UTC+1 en diciembre).
  const antes = new Date("2026-12-23T13:59:00Z");
  const despues = new Date("2026-12-23T14:00:00Z");
  it.each(["alcobendas", "pozuelo"])("%s", async (storeId) => {
    const { earliestDate } = await import("~/lib/entrega");
    expect(earliestDate("recogida", antes, { storeId })).toBe("2026-12-24");
    expect(earliestDate("recogida", despues, { storeId })).not.toBe("2026-12-24");
  });
  it("también el reparto", async () => {
    const { earliestDate } = await import("~/lib/entrega");
    expect(earliestDate("domicilio", antes)).toBe("2026-12-24");
    expect(earliestDate("domicilio", despues)).not.toBe("2026-12-24");
  });
});
