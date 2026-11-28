// Early-warning rules for cow productivity. Signals only — never a diagnosis.
export type MilkTest = { test_date: string; milk_kg: number | null; fat: number | null; protein: number | null; scc: number | null; dim: number | null };
export type Ev = { date: string | null };
export type CowInput = {
  id: number;
  tests: MilkTest[]; // any order
  calvings: Ev[];
  inseminations: (Ev & { result: string | null })[];
  treatments: (Ev & { diagnosis: string | null })[];
};
export type Severity = "high" | "medium" | "low";
export type Signal = { code: string; severity: Severity; text: string };
export type CowAlert = { id: number; score: number; signals: Signal[]; context: string[]; lastYield: number | null; lastDate: string | null };

export const RULES = {
  dropPct: 20, // drop vs previous test, %
  dropVsAvgPct: 25, // drop vs own average of prior 3 tests, %
  lateDim: 270, // after this DIM a decline is expected
  calvingWindowDays: 14, // drop this soon after calving is expected
  eventWindowDays: 45, // events in this window before the drop are shown as context
  sccHigh: 200, // x1000/ml
  fpHigh: 1.5, // fat/protein ratio, early lactation
  fpLow: 1.0,
  fpDim: 100,
  openDim: 150, // DIM without confirmed pregnancy
  staleDays: 60, // no milk test for this long
};

const day = 86400000;
const diffDays = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / day);
const W: Record<Severity, number> = { high: 3, medium: 2, low: 1 };

export function assessCow(c: CowInput, today: string): CowAlert | null {
  const t = [...c.tests].filter((x) => x.milk_kg != null).sort((a, b) => a.test_date.localeCompare(b.test_date));
  const last = t.at(-1);
  if (!last) return null;
  const signals: Signal[] = [];
  const context: string[] = [];
  const lastCalving = c.calvings.map((e) => e.date).filter((d): d is string => !!d && d <= last.test_date).sort().at(-1);
  const prev = t.at(-2);
  const dim = last.dim ?? 0;
  const y = last.milk_kg ?? 0;

  if (prev && prev.milk_kg && diffDays(last.test_date, prev.test_date) < 70) {
    const drop = ((prev.milk_kg - y) / prev.milk_kg) * 100;
    const prior = t.slice(-4, -1).map((x) => x.milk_kg ?? 0);
    const avg = prior.reduce((s, v) => s + v, 0) / (prior.length || 1);
    const dropAvg = avg ? ((avg - y) / avg) * 100 : 0;
    const sameLact = !lastCalving || prev.test_date >= lastCalving;
    if (sameLact && dim < RULES.lateDim && (drop >= RULES.dropPct || (prior.length >= 3 && dropAvg >= RULES.dropVsAvgPct))) {
      const nearCalving = lastCalving != null && diffDays(last.test_date, lastCalving) <= RULES.calvingWindowDays;
      const from = new Date(Date.parse(last.test_date) - RULES.eventWindowDays * day).toISOString().slice(0, 10);
      const inWin = (d: string | null) => !!d && d >= from && d <= last.test_date;
      c.treatments.filter((e) => inWin(e.date)).forEach((e) => context.push(`Лечение ${e.date}: ${e.diagnosis ?? "—"}`));
      c.inseminations.filter((e) => inWin(e.date)).forEach((e) => context.push(`Осеменение ${e.date}`));
      if (lastCalving && inWin(lastCalving)) context.push(`Отёл ${lastCalving}`);
      const explained = context.length > 0;
      signals.push({
        code: "yield_drop",
        severity: nearCalving ? "low" : explained ? "medium" : "high",
        text: `Удой снизился на ${Math.round(Math.max(drop, dropAvg))}% (${prev.milk_kg} → ${y} кг)${explained ? "" : " без связанных событий"}`,
      });
    }
  }
  if (last.scc != null && last.scc > RULES.sccHigh) {
    const twice = prev?.scc != null && prev.scc > RULES.sccHigh;
    signals.push({ code: "scc", severity: twice ? "high" : "medium", text: `Соматические клетки ${last.scc} тыс/мл${twice ? " — два контроля подряд" : ""}` });
  }
  if (last.fat && last.protein && dim <= RULES.fpDim) {
    const r = last.fat / last.protein;
    if (r > RULES.fpHigh || r < RULES.fpLow) signals.push({ code: "fat_protein", severity: "medium", text: `Соотношение жир/белок ${r.toFixed(2)} в начале лактации` });
  }
  if (lastCalving && dim >= RULES.openDim) {
    const preg = c.inseminations.some((e) => e.date && e.date > lastCalving && e.result === "стельная");
    if (!preg) signals.push({ code: "open", severity: "low", text: `${dim} дней после отёла без подтверждённой стельности` });
  }
  if (diffDays(today, last.test_date) > RULES.staleDays && dim < RULES.lateDim) {
    signals.push({ code: "stale", severity: "low", text: `Нет контрольной дойки ${diffDays(today, last.test_date)} дней` });
  }
  if (!signals.length) return null;
  return { id: c.id, score: signals.reduce((s, x) => s + W[x.severity], 0), signals, context, lastYield: last.milk_kg, lastDate: last.test_date };
}
