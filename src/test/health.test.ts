import { describe, expect, it } from "vitest";
import { assessCow, type MilkTest } from "@/lib/health";

const mt = (test_date: string, milk_kg: number, dim: number, scc = 100): MilkTest => ({ test_date, milk_kg, dim, scc, fat: 3.8, protein: 3.2 });
const base = { id: 1, calvings: [{ date: "2026-01-01" }], inseminations: [], treatments: [] };

describe("assessCow", () => {
  it("flags an unexplained yield drop as high", () => {
    const a = assessCow({ ...base, tests: [mt("2026-03-01", 40, 59), mt("2026-04-01", 30, 90)] }, "2026-04-10");
    expect(a?.signals.find((s) => s.code === "yield_drop")?.severity).toBe("high");
  });
  it("links a drop to a vet treatment and lowers severity", () => {
    const a = assessCow({ ...base, treatments: [{ date: "2026-03-20", diagnosis: "Мастит" }], tests: [mt("2026-03-01", 40, 59), mt("2026-04-01", 30, 90)] }, "2026-04-10");
    const s = a?.signals.find((x) => x.code === "yield_drop");
    expect(s?.severity).toBe("medium");
    expect(a?.context.some((c) => c.includes("Мастит"))).toBe(true);
  });
  it("ignores a decline in late lactation", () => {
    const a = assessCow({ ...base, tests: [mt("2026-09-01", 20, 243), mt("2026-10-01", 14, 273)] }, "2026-10-05");
    expect(a?.signals.some((s) => s.code === "yield_drop") ?? false).toBe(false);
  });
  it("flags high SCC on two consecutive tests as high", () => {
    const a = assessCow({ ...base, tests: [mt("2026-03-01", 30, 59, 350), mt("2026-04-01", 30, 90, 400)] }, "2026-04-10");
    expect(a?.signals.find((s) => s.code === "scc")?.severity).toBe("high");
  });
  it("returns nothing for a stable cow", () => {
    expect(assessCow({ ...base, tests: [mt("2026-03-01", 30, 59), mt("2026-04-01", 29, 90)] }, "2026-04-10")).toBeNull();
  });
});
