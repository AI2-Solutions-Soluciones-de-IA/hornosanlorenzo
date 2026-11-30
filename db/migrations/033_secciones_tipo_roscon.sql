-- Cuarto bloque de Este mes (30-11-2026): Roscones, detrás de promociones,
-- sugerencias y novedades.
alter table secciones_este_mes drop constraint if exists secciones_este_mes_tipo_check;
alter table secciones_este_mes
  add constraint secciones_este_mes_tipo_check
    check (tipo in ('promocion', 'sugerencia', 'novedad', 'roscon'));
