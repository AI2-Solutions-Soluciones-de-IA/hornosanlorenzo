import { describe, expect, it, beforeAll, afterAll } from "vitest";

// Como en `capacidad.test.ts`: el repositorio se importa en el beforeAll,
// después de apuntar DATABASE_URL a la base de pruebas.
const URL_PRUEBAS = process.env.DATABASE_URL_TEST;
const describeSiHayBD = URL_PRUEBAS ? describe : describe.skip;

describeSiHayBD("precios programados", () => {
  let pool: import("pg").Pool;
  let repo: typeof import("~/lib/db/precios-programados");
  const SLUG = "prueba-precio-programado";
  let productoId = "";

  beforeAll(async () => {
    process.env.DATABASE_URL = URL_PRUEBAS;
    const { Pool } = await import("pg");
    pool = new Pool({ connectionString: URL_PRUEBAS, max: 2 });
    repo = await import("~/lib/db/precios-programados");
    await pool.query("delete from productos where slug = $1", [SLUG]);
    productoId = (
      await pool.query(
        `insert into productos (slug, name, category, price_cents, short_description)
         values ($1, 'Prueba', 'dulces', 1000, 'Prueba') returning id`,
        [SLUG],
      )
    ).rows[0].id;
    await pool.query(
      `insert into variantes (producto_id, variant_id, label, price_cents) values ($1, 'grande', 'Grande', 2000)`,
      [productoId],
    );
  });

  afterAll(async () => {
    await pool.query("delete from productos where slug = $1", [SLUG]);
    await pool.end();
  });

  const precio = async () =>
    (await pool.query("select price_cents from productos where id = $1", [productoId])).rows[0]
      .price_cents;
  const precioGrande = async () =>
    (
      await pool.query(
        "select price_cents from variantes where producto_id = $1 and variant_id = 'grande'",
        [productoId],
      )
    ).rows[0].price_cents;

  it("no cambia nada antes de su día y lo aplica una sola vez en su día", async () => {
    await pool.query(
      `insert into precios_programados (producto_id, variant_id, price_cents, desde) values
       ($1, null, 1100, '2031-01-02'), ($1, 'grande', 2200, '2031-01-02'), ($1, 'no-existe', 999, '2031-01-02')`,
      [productoId],
    );
    await repo.aplicarPreciosProgramados("2031-01-01");
    expect(await precio()).toBe(1000);
    expect(await precioGrande()).toBe(2000);

    const r = await repo.aplicarPreciosProgramados("2031-01-02");
    expect(r.aplicados).toBe(2);
    expect(r.sinDestino).toBe(1);
    expect(await precio()).toBe(1100);
    expect(await precioGrande()).toBe(2200);

    // Ya aplicados: un cambio a mano después no se pisa la noche siguiente.
    await pool.query("update productos set price_cents = 1050 where id = $1", [productoId]);
    const otra = await repo.aplicarPreciosProgramados("2031-01-03");
    expect(otra.aplicados).toBe(0);
    expect(await precio()).toBe(1050);
  });
});
