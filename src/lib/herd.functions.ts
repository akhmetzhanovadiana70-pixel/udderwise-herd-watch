import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assessCow, type CowAlert } from "./health";
import { GAP_FIELDS } from "./herd";
import { canEditAnimal } from "./roles";

const auth = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]);

// PostgREST caps responses at 1000 rows: page through bigger reads.
async function all<T>(q: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const out: T[] = [];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await q(i, i + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}

export const listAnimals = auth
  .inputValidator((d) => z.object({ q: z.string(), status: z.string(), gaps: z.boolean(), page: z.number() }).parse(d))
  .handler(async ({ data, context }) => {
    let q = context.supabase.from("animals").select("id,inz,name,sex,breed,birth_date,group_name,status,mother_id,father,weight_kg", { count: "exact" });
    if (data.q) {
      const n = Number(data.q);
      q = Number.isInteger(n) ? q.or(`id.eq.${n},inz.ilike.%${data.q}%`) : q.or(`name.ilike.%${data.q}%,inz.ilike.%${data.q}%`);
    }
    if (data.status === "active") q = q.eq("status", "в стаде");
    if (data.gaps) q = q.or(GAP_FIELDS.map((f) => `${f}.is.null`).join(","));
    const { data: rows, count, error } = await q.order("id").range(data.page * 50, data.page * 50 + 49);
    if (error) throw new Error(error.message);
    return { rows: rows ?? [], count: count ?? 0 };
  });

export const herdSummary = auth.handler(async ({ context }) => {
  const rows = await all((a, b) => context.supabase.from("animals").select("group_name,status,inz,name,mother_id,father,birth_date,weight_kg").eq("status", "в стаде").range(a, b));
  const groups: Record<string, number> = {};
  let incomplete = 0;
  for (const r of rows) {
    const g = r.group_name ?? "Без группы";
    groups[g] = (groups[g] ?? 0) + 1;
    if (GAP_FIELDS.some((f) => r[f] == null)) incomplete++;
  }
  return { total: rows.length, incomplete, groups: Object.entries(groups).sort((x, y) => y[1] - x[1]) };
});

export const getAnimal = auth
  .inputValidator((d) => z.object({ id: z.number() }).parse(d))
  .handler(async ({ data, context }) => {
    const s = context.supabase;
    const [a, m, i, c, v, d] = await Promise.all([
      s.from("animals").select("*").eq("id", data.id).maybeSingle(),
      s.from("milk_tests").select("test_date,milk_kg,fat,protein,scc,dim").eq("animal_id", data.id).order("test_date"),
      s.from("inseminations").select("*").eq("animal_id", data.id).order("ins_date"),
      s.from("calvings").select("*").eq("animal_id", data.id).order("calving_date"),
      s.from("vet_treatments").select("*").eq("animal_id", data.id).order("treat_date"),
      s.from("disposals").select("*").eq("animal_id", data.id),
    ]);
    if ([a, m, i, c, v, d].some((r) => r.error)) throw new Error("Не удалось загрузить историю животного");
    if (!a.data) return null;
    const tests = m.data ?? [];
    const today = tests.at(-1)?.test_date ?? new Date().toISOString().slice(0, 10);
    const alert = assessCow({ id: data.id, tests, calvings: (c.data ?? []).map((x) => ({ date: x.calving_date })), inseminations: (i.data ?? []).map((x) => ({ date: x.ins_date, result: x.us_result })), treatments: (v.data ?? []).map((x) => ({ date: x.treat_date, diagnosis: x.diagnosis })) }, today);
    return { animal: a.data, tests, inseminations: i.data ?? [], calvings: c.data ?? [], treatments: v.data ?? [], disposals: d.data ?? [], alert };
  });

const editSchema = z.object({
  id: z.number(),
  name: z.string().nullable(), inz: z.string().nullable(), breed: z.string().nullable(), sex: z.string().nullable(),
  birth_date: z.string().nullable(), mother_id: z.number().int().nullable(), father: z.string().nullable(),
  group_name: z.string().nullable(), status: z.string().nullable(), note: z.string().nullable(),
  weight_kg: z.number().positive().max(2000).nullable(), weight_date: z.string().nullable(),
});
export const updateAnimal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => editSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { id, ...rest } = data;
    const roles = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId);
    if (roles.error || !canEditAnimal((roles.data ?? []).map((r) => r.role))) throw new Error("Нет прав на изменение паспорта");
    const { data: saved, error } = await context.supabase.from("animals").update({ ...rest, updated_at: new Date().toISOString(), updated_by: context.userId }).eq("id", id).select("id").maybeSingle();
    if (error) throw new Error(error.message);
    if (!saved) throw new Error("Паспорт не сохранён");
    return { ok: true };
  });

export const weightRanking = auth
  .inputValidator((d) => z.object({ dir: z.string(), status: z.string(), group: z.string() }).parse(d))
  .handler(async ({ data, context }) => {
    const rows = await all((a, b) => {
      let q = context.supabase.from("animals").select("id,name,inz,sex,group_name,status,weight_kg,weight_date").not("weight_kg", "is", null);
      if (data.status === "active") q = q.eq("status", "в стаде");
      if (data.group) q = q.eq("group_name", data.group);
      return q.order("weight_kg", { ascending: data.dir === "asc" }).order("id").range(a, b);
    });
    const { count } = await context.supabase.from("animals").select("id", { count: "exact", head: true }).is("weight_kg", null).eq("status", "в стаде");
    return { rows, missing: count ?? 0 };
  });

export const getAlerts = auth.handler(async ({ context }) => {
  const s = context.supabase;
  const { data: mx } = await s.from("milk_tests").select("test_date").order("test_date", { ascending: false }).limit(1);
  const today = mx?.[0]?.test_date ?? new Date().toISOString().slice(0, 10);
  const since = new Date(Date.parse(today) - 400 * 86400000).toISOString().slice(0, 10);
  const [cows, tests, cal, ins, vet] = await Promise.all([
    all((a, b) => s.from("animals").select("id,name,group_name").eq("status", "в стаде").range(a, b)),
    all((a, b) => s.from("milk_tests").select("animal_id,test_date,milk_kg,fat,protein,scc,dim").gte("test_date", since).order("id").range(a, b)),
    all((a, b) => s.from("calvings").select("animal_id,calving_date").gte("calving_date", since).order("id").range(a, b)),
    all((a, b) => s.from("inseminations").select("animal_id,ins_date,us_result").gte("ins_date", since).order("id").range(a, b)),
    all((a, b) => s.from("vet_treatments").select("animal_id,treat_date,diagnosis").gte("treat_date", since).order("id").range(a, b)),
  ]);
  const by = <T extends { animal_id: number }>(r: T[]) => { const m = new Map<number, T[]>(); r.forEach((x) => m.set(x.animal_id, [...(m.get(x.animal_id) ?? []), x])); return m; };
  const T = by(tests), C = by(cal), I = by(ins), V = by(vet);
  const out: (CowAlert & { name: string | null; group: string | null })[] = [];
  for (const cow of cows) {
    const a = assessCow({ id: cow.id, tests: T.get(cow.id) ?? [], calvings: (C.get(cow.id) ?? []).map((x) => ({ date: x.calving_date })), inseminations: (I.get(cow.id) ?? []).map((x) => ({ date: x.ins_date, result: x.us_result })), treatments: (V.get(cow.id) ?? []).map((x) => ({ date: x.treat_date, diagnosis: x.diagnosis })) }, today);
    if (a) out.push({ ...a, name: cow.name, group: cow.group_name });
  }
  out.sort((x, y) => y.score - x.score);
  return { today, alerts: out };
});
