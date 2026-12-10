import { describe, expect, it } from "vitest";
import { safeNextPath } from "./safe-path";

describe("safeNextPath", () => {
  it("garde les chemins internes", () => {
    expect(safeNextPath("/mon-ecole/explorer?promo=2025")).toBe("/mon-ecole/explorer?promo=2025");
    expect(safeNextPath("/")).toBe("/");
  });

  it("refuse les adresses vers un autre site", () => {
    for (const value of ["//evil.com", "/\\evil.com", "/\\/evil.com", "https://evil.com", "evil.com", "/\tevil.com", null, 42]) {
      expect(safeNextPath(value)).toBe("/");
    }
  });
});
