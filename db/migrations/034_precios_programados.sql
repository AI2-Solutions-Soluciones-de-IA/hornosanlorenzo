-- Precios que entran en vigor un día (18-12-2026: subida del 2-1-2027).
-- Hasta `desde` no cambian nada; el cron de cada noche
-- (`/api/cron/revalidar`) los pasa a `productos` o `variantes` y marca
-- `aplicado_en`. Sin `variant_id`, el precio del producto; con él, el de ese
-- tamaño.
create table if not exists precios_programados (
  id          uuid primary key default gen_random_uuid(),
  producto_id uuid not null references productos(id) on delete cascade,
  variant_id  text,
  price_cents integer not null check (price_cents > 0),
  desde       date not null,
  aplicado_en timestamptz,
  creado_en   timestamptz not null default now()
);

create unique index if not exists precios_programados_unico
  on precios_programados (producto_id, coalesce(variant_id, ''), desde);

create index if not exists precios_programados_pendientes
  on precios_programados (desde) where aplicado_en is null;
