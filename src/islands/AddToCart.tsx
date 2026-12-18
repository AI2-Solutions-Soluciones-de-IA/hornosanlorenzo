import { useState } from "react";
import { anadirConAviso, type CartItem } from "~/lib/cart";
import { maxUnidades, limiteUnidadesCopy, tamanoAgotado } from "~/lib/limites-pedido";
import { emitToast } from "~/islands/ToastHost";
import { formatPriceCents } from "~/lib/format";

/** `precioAntesCents`: con oferta de Este mes, el de siempre para tacharlo. */
type Variant = { id: string; label: string; priceCents: number; precioAntesCents?: number };

type Props = {
  slug: string;
  name: string;
  unitPriceCents: number;
  /** Sin tamaños y con oferta: el precio de siempre, que se tacha. */
  unitPriceAntesCents?: number;
  unit?: string;
  variants?: Variant[];
  compact?: boolean;
  /** Arranca en el último tamaño, el más grande (`~/lib/tamanos.ts`). */
  empiezaPorElMayor?: boolean;
};

export default function AddToCart({
  slug,
  name,
  unitPriceCents,
  unitPriceAntesCents,
  unit,
  variants,
  compact,
  empiezaPorElMayor = false,
}: Props) {
  // Si solo algún tamaño está de oferta, se abre en ese: si no, la oferta
  // de Este mes queda escondida detrás del desplegable. Con varios de oferta,
  // el primero en el orden de partida (el más grande, si empieza por él).
  const [variantId, setVariantId] = useState<string | undefined>(() => {
    const orden = empiezaPorElMayor ? [...(variants ?? [])].reverse() : variants ?? [];
    const pedibles = orden.filter((v) => !tamanoAgotado(slug, v.id));
    return (
      pedibles.find((v) => v.precioAntesCents !== undefined) ??
      pedibles[0] ??
      orden[0]
    )?.id;
  });
  const [qty, setQty] = useState(1);

  const variant = variants?.find((v) => v.id === variantId);
  /** Ese tamaño se ve pero no se puede añadir (`tamanoAgotado`). */
  const agotado = tamanoAgotado(slug, variant?.id);
  const finalPrice = variant?.priceCents ?? unitPriceCents;
  const precioAntes = variant ? variant.precioAntesCents : unitPriceAntesCents;
  const tachado = precioAntes !== undefined && (
    <s
      style={{
        fontSize: "0.7em",
        fontWeight: 400,
        // En la tarjeta va sobre la línea moka: el color de esta, atenuado.
        ...(compact ? { opacity: 0.75 } : { color: "var(--color-ink-muted)" }),
        marginRight: "0.4em",
      }}
    >
      <span className="sr-only">Antes </span>
      {formatPriceCents(precioAntes)}
    </s>
  );

  function onAdd() {
    if (agotado) return;
    const item: Omit<CartItem, "qty"> & { qty: number } = {
      slug,
      name,
      variantId: variant?.id,
      variantLabel: variant?.label,
      unitPriceCents: finalPrice,
      qty,
    };
    const { mensaje, aviso } = anadirConAviso(
      item,
      `${name}${variant ? ` (${variant.label})` : ""}`,
    );
    emitToast(mensaje, { aviso });
  }

  // Va dentro de la línea moka de la tarjeta (`.linea-compra`).
  const compactButton = (
    <button
      onClick={onAdd}
      disabled={agotado}
      style={{
        opacity: agotado ? 0.6 : 1,
        background: "var(--color-leche)",
        color: "var(--color-moka)",
        border: "none",
        padding: "0.5rem 1rem",
        borderRadius: "var(--radius-boton)",
        fontWeight: 600,
        fontSize: 13,
        cursor: agotado ? "not-allowed" : "pointer",
        whiteSpace: "nowrap",
      }}
    >
      {agotado ? "Agotado" : "Añadir"}
    </button>
  );

  if (compact) {
    // Sin tamaños la tarjeta ya pinta el precio: aquí solo va el botón.
    if (!variants || variants.length <= 1) return compactButton;

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
        <select
          value={variantId}
          onChange={(e) => setVariantId(e.target.value)}
          aria-label={`Tamaño de ${name}`}
          style={{
            appearance: "none",
            WebkitAppearance: "none",
            width: "100%",
            minHeight: 40,
            padding: "0 2rem 0 0.75rem",
            border: "1px solid var(--color-line)",
            borderRadius: 0,
            background:
              "var(--color-leche) url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='11' height='8' viewBox='0 0 12 12' fill='none' stroke='%23322820' stroke-width='1.6'%3E%3Cpath d='m2 4.5 4 3.5 4-3.5'/%3E%3C/svg%3E\") no-repeat right 0.75rem center",
            color: "var(--color-ink)",
            font: "inherit",
            fontSize: 13,
            cursor: "pointer",
          }}
        >
          {variants.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
              {tamanoAgotado(slug, v.id) ? " — agotado" : ""}
            </option>
          ))}
        </select>

        <div className="linea-compra">
          <p
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.25rem",
              fontWeight: 600,
              margin: 0,
            }}
          >
            {tachado}
            {formatPriceCents(finalPrice)}
          </p>
          {compactButton}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <p
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "1.875rem",
          lineHeight: 1.1,
          margin: 0,
        }}
      >
        {tachado}
        {formatPriceCents(finalPrice)}
        {unit && (
          <span
            style={{
              fontSize: "0.875rem",
              color: "var(--color-ink-muted)",
              fontWeight: 400,
            }}
          >
            {" "}
            / {unit}
          </span>
        )}
      </p>

      {variants && variants.length > 1 && (
        <fieldset style={{ border: "none", padding: 0 }}>
          <legend
            style={{
              fontSize: 11,
              textTransform: "uppercase",
              letterSpacing: "0.18em",
              color: "var(--color-ink-muted)",
              fontWeight: 600,
              marginBottom: 8,
            }}
          >
            Tamaño / opción
          </legend>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {variants.map((v) => (
              <label
                key={v.id}
                style={{
                  // `relative`: la casilla invisible de dentro va `absolute`, y
                  // sin esto se posicionaba contra un antepasado de fuera del
                  // carrusel de la portada, escapaba de su recorte y daba
                  // scroll horizontal a toda la página en el móvil (9-10-2026).
                  position: "relative",
                  cursor: "pointer",
                  padding: "0.5rem 0.875rem",
                  border:
                    variantId === v.id
                      ? "2px solid var(--color-ink)"
                      : "1px solid var(--color-line)",
                  borderRadius: "var(--radius-boton)",
                  background:
                    variantId === v.id ? "var(--color-cream)" : "white",
                  fontSize: 14,
                }}
              >
                <input
                  type="radio"
                  name="variant"
                  value={v.id}
                  checked={variantId === v.id}
                  onChange={() => setVariantId(v.id)}
                  style={{
                    position: "absolute",
                    opacity: 0,
                    pointerEvents: "none",
                  }}
                />
                {v.label}
                {tamanoAgotado(slug, v.id) ? " · agotado" : ""}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
        <label
          style={{
            fontSize: 11,
            textTransform: "uppercase",
            letterSpacing: "0.18em",
            color: "var(--color-ink-muted)",
            fontWeight: 600,
          }}
          htmlFor="qty"
        >
          Cantidad
        </label>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            border: "1px solid var(--color-line)",
            borderRadius: 0,
          }}
        >
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label="Reducir cantidad"
            style={{
              background: "transparent",
              border: "none",
              width: 36,
              height: 36,
              cursor: "pointer",
              fontSize: 16,
            }}
          >
            −
          </button>
          <span
            id="qty"
            style={{ minWidth: 28, textAlign: "center", fontWeight: 600 }}
          >
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(maxUnidades(slug), q + 1))}
            disabled={qty >= maxUnidades(slug)}
            aria-label="Aumentar cantidad"
            style={{
              background: "transparent",
              border: "none",
              width: 36,
              height: 36,
              cursor: "pointer",
              fontSize: 16,
            }}
          >
            +
          </button>
        </div>
      </div>
      {qty >= maxUnidades(slug) && (
        <p style={{ fontSize: 13, color: "var(--color-ink-muted)", margin: 0 }}>
          {limiteUnidadesCopy(slug)}
        </p>
      )}

      {agotado && (
        <p style={{ fontSize: 13, color: "var(--color-teja)", margin: 0 }}>
          {`El de ${variant?.label} está agotado hasta nuevo aviso. Elige otro tamaño.`}
        </p>
      )}
      <button
        onClick={onAdd}
        disabled={agotado}
        style={{
          opacity: agotado ? 0.5 : 1,
          background: "var(--color-boton)",
          color: "var(--color-leche)",
          border: "none",
          padding: "0.875rem 1.5rem",
          borderRadius: "var(--radius-boton)",
          fontSize: 15,
          fontWeight: 700,
          cursor: agotado ? "not-allowed" : "pointer",
          transition: "transform .15s",
        }}
      >
        {agotado ? "Agotado" : `Añadir al pedido · ${formatPriceCents(finalPrice * qty)}`}
      </button>
    </div>
  );
}
