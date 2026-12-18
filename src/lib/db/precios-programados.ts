import { pool } from "~/lib/db/pool";

/**
 * Precios con fecha de entrada en vigor (`precios_programados`, migración
 * 034). Se cargan antes y no cambian nada hasta su día: el cron de cada
 * noche llama a `aplicarPreciosProgramados`, que los pasa al producto o al
 * tamaño y los marca como aplicados. Lo que se cobra sigue saliendo siempre
 * de `productos` y `variantes`, como hasta ahora.
 */

export type ResultadoAplicar = {
  aplicados: number;
  /** Pendientes cuyo producto o tamaño ya no existe: se marcan y se avisan. */
  sinDestino: number;
};

/**
 * Aplica los pendientes con `desde` hasta `hoyISO` (por defecto, hoy en
 * Madrid). Todo en una transacción: o entran todos los del día, o ninguno.
 */
export async function aplicarPreciosProgramados(
  hoyISO?: string,
): Promise<ResultadoAplicar> {
  const cliente = await pool.connect();
  try {
    await cliente.query("begin");
    const hoy = hoyISO
      ? hoyISO
      : (
          await cliente.query<{ hoy: string }>(
            `select to_char((now() at time zone 'Europe/Madrid')::date, 'YYYY-MM-DD') as hoy`,
          )
        ).rows[0].hoy;

    // Del más antiguo al más nuevo: si hay dos para el mismo precio, gana
    // el último.
    const { rows } = await cliente.query<{
      id: string;
      producto_id: string;
      variant_id: string | null;
      price_cents: number;
    }>(
      `select id, producto_id, variant_id, price_cents
         from precios_programados
        where aplicado_en is null and desde <= $1
        order by desde, creado_en
          for update`,
      [hoy],
    );

    let aplicados = 0;
    let sinDestino = 0;
    for (const r of rows) {
      const res = r.variant_id
        ? await cliente.query(
            `update variantes set price_cents = $1
              where producto_id = $2 and variant_id = $3`,
            [r.price_cents, r.producto_id, r.variant_id],
          )
        : await cliente.query(
            `update productos set price_cents = $1, updated_at = now()
              where id = $2`,
            [r.price_cents, r.producto_id],
          );
      if (res.rowCount) aplicados++;
      else sinDestino++;
      if (r.variant_id && res.rowCount)
        await cliente.query(`update productos set updated_at = now() where id = $1`, [
          r.producto_id,
        ]);
      await cliente.query(
        `update precios_programados set aplicado_en = now() where id = $1`,
        [r.id],
      );
    }
    await cliente.query("commit");
    return { aplicados, sinDestino };
  } catch (error) {
    await cliente.query("rollback");
    throw error;
  } finally {
    cliente.release();
  }
}
