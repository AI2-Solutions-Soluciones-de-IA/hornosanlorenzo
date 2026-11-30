import { describe, expect, it } from "vitest";
import { esProximamente } from "~/lib/proximamente";

describe("próximamente", () => {
  it("un roscón marcado como agotado sale como «Próximamente»", () => {
    expect(esProximamente({ slug: "roscon-relleno-de-nata", agotado: true })).toBe(true);
  });
  it("sin marcar, se puede comprar; y el resto de agotados siguen siendo agotados", () => {
    expect(esProximamente({ slug: "roscon-relleno-de-nata", agotado: false })).toBe(false);
    expect(esProximamente({ slug: "empanada-de-bonito", agotado: true })).toBe(false);
  });
});
