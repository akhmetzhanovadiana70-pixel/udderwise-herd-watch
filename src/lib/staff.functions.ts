import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ROLES, canWrite, canRemoveRole, type Role } from "./roles";

const get = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]);
const post = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]);

type Ctx = { supabase: import("@supabase/supabase-js").SupabaseClient<import("@/integrations/supabase/types").Database>; userId: string };
async function rolesOf(c: Ctx): Promise<Role[]> {
  const { data, error } = await c.supabase.from("user_roles").select("role").eq("user_id", c.userId);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => r.role);
}

export const getMe = get.handler(async ({ context }) => {
  const [roles, p] = await Promise.all([rolesOf(context), context.supabase.from("profiles").select("full_name,email").eq("id", context.userId).maybeSingle()]);
  return { userId: context.userId, roles, name: p.data?.full_name ?? null, email: p.data?.email ?? null };
});

export const listStaff = get.handler(async ({ context }) => {
  if (!(await rolesOf(context)).includes("manager")) throw new Error("Доступно только руководителю");
  const s = context.supabase;
  const [p, r] = await Promise.all([s.from("profiles").select("id,email,full_name,created_at").order("created_at"), s.from("user_roles").select("user_id,role")]);
  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const tables = ["inseminations", "vet_treatments", "calvings", "milk_tests"] as const;
  const counts = await Promise.all(tables.map((t) => s.from(t).select("created_by").not("created_by", "is", null).gte("created_at", since).limit(5000)));
  const act: Record<string, Record<string, number>> = {};
  if (p.error || r.error || counts.some((c) => c.error)) throw new Error("Не удалось загрузить сотрудников");
  counts.forEach((c, i) => (c.data ?? []).forEach((x) => { const u = x.created_by; const table = tables[i]; if (!u || !table) return; act[u] ??= {}; act[u][table] = (act[u][table] ?? 0) + 1; }));
  return (p.data ?? []).map((u) => ({ ...u, roles: (r.data ?? []).filter((x) => x.user_id === u.id).map((x) => x.role), activity: act[u.id] ?? {} }));
});

export const setRole = post
  .inputValidator((d) => z.object({ userId: z.string().uuid(), role: z.enum(ROLES), on: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    if (!(await rolesOf(context)).includes("manager")) throw new Error("Доступно только руководителю");
    if (!data.on && !canRemoveRole(context.userId, data.userId, data.role)) throw new Error("Нельзя снять роль руководителя с себя");
    const q = data.on
      ? context.supabase.from("user_roles").upsert({ user_id: data.userId, role: data.role }, { onConflict: "user_id,role", ignoreDuplicates: true })
      : context.supabase.from("user_roles").delete().eq("user_id", data.userId).eq("role", data.role);
    const { error } = await q;
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const d = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Укажите дату");
const txt = z.string().trim().max(300).optional().transform((v) => (v ? v : null));
const num = (max: number) => z.number().min(0).max(max).nullable();
export const recordSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("insemination"), animal_id: z.number().int(), ins_date: d, bull: z.string().trim().min(1, "Укажите быка").max(100), technician: txt, method: txt }),
  z.object({ kind: z.literal("treatment"), animal_id: z.number().int(), treat_date: d, diagnosis: z.string().trim().min(1, "Опишите симптомы / мероприятие").max(300), drug: txt, dose: txt, route: txt, course_days: z.number().int().min(0).max(365).nullable(), milk_withdrawal_days: z.number().int().min(0).max(365).nullable(), vet: txt }),
  z.object({ kind: z.literal("calving"), animal_id: z.number().int(), calving_date: d, ease: txt, calf_sex: txt, calf_weight: num(100), calf_id: z.number().int().nullable(), note: txt }),
  z.object({ kind: z.literal("milk"), animal_id: z.number().int(), test_date: d, milk_kg: num(120), fat: num(15), protein: num(10), scc: num(100000) }),
]);
export type RecordInput = z.input<typeof recordSchema>;

export const addRecord = post
  .inputValidator((x) => recordSchema.parse(x))
  .handler(async ({ data, context }) => {
    const s = context.supabase;
    const roles = await rolesOf(context);
    if (!canWrite(roles, data.kind)) return { ok: false as const, error: "Ваша роль не позволяет вносить такие записи" };
    if (Date.parse(Object.values(data).find((v) => typeof v === "string" && /^\d{4}-/.test(v)) as string) > Date.now() + 86400000) return { ok: false as const, error: "Дата не может быть в будущем" };
    const { data: cow } = await s.from("animals").select("id,status,sex").eq("id", data.animal_id).maybeSingle();
    if (!cow) return { ok: false as const, error: `Животное с инв. № ${data.animal_id} не найдено` };
    const meta = { created_by: context.userId, source: "приложение" };
    const kind = data.kind;
    let res;
    if (kind === "insemination") {
      const { kind: _k, ...r } = data as Extract<typeof data, { kind: "insemination" }>; void _k;
      const dup = await s.from("inseminations").select("id").eq("animal_id", r.animal_id).eq("ins_date", r.ins_date).limit(1);
      if (dup.data?.length) return { ok: false as const, error: "Осеменение на эту дату уже записано" };
      res = await s.from("inseminations").insert({ ...r, ...meta });
    } else if (kind === "treatment") {
      const { kind: _k, ...r } = data as Extract<typeof data, { kind: "treatment" }>; void _k;
      const dup = await s.from("vet_treatments").select("id").eq("animal_id", r.animal_id).eq("treat_date", r.treat_date).eq("diagnosis", r.diagnosis).limit(1);
      if (dup.data?.length) return { ok: false as const, error: "Такая запись на эту дату уже есть" };
      res = await s.from("vet_treatments").insert({ ...r, ...meta });
    } else if (kind === "calving") {
      const { kind: _k, ...r } = data as Extract<typeof data, { kind: "calving" }>; void _k;
      const prev = await s.from("calvings").select("calving_date,lactation_no").eq("animal_id", r.animal_id).order("calving_date", { ascending: false }).limit(1);
      const last = prev.data?.[0];
      if (last?.calving_date && Math.abs(Date.parse(r.calving_date) - Date.parse(last.calving_date)) < 240 * 86400000) return { ok: false as const, error: "Отёл ближе 240 дней к предыдущему — проверьте дату" };
      res = await s.from("calvings").insert({ ...r, lactation_no: (last?.lactation_no ?? 0) + 1, ...meta });
    } else {
      const { kind: _k, ...r } = data as Extract<typeof data, { kind: "milk" }>; void _k;
      if (r.milk_kg == null && r.fat == null && r.protein == null && r.scc == null) return { ok: false as const, error: "Заполните хотя бы один показатель" };
      const dup = await s.from("milk_tests").select("id").eq("animal_id", r.animal_id).eq("test_date", r.test_date).limit(1);
      if (dup.data?.length) return { ok: false as const, error: "Дойка на эту дату уже записана" };
      const cal = await s.from("calvings").select("calving_date").eq("animal_id", r.animal_id).lte("calving_date", r.test_date).order("calving_date", { ascending: false }).limit(1);
      const cd = cal.data?.[0]?.calving_date;
      res = await s.from("milk_tests").insert({ ...r, dim: cd ? Math.round((Date.parse(r.test_date) - Date.parse(cd)) / 86400000) : null, ...meta });
    }
    if (res.error) { console.error(res.error); return { ok: false as const, error: "Не удалось сохранить запись" }; }
    return { ok: true as const };
  });

export const myRecent = get.handler(async ({ context }) => {
  const s = context.supabase;
  const pick = "id,animal_id,created_at";
  const [i, v, c, m] = await Promise.all([
    s.from("inseminations").select(`${pick},ins_date,bull`).eq("created_by", context.userId).order("created_at", { ascending: false }).limit(10),
    s.from("vet_treatments").select(`${pick},treat_date,diagnosis,drug`).eq("created_by", context.userId).order("created_at", { ascending: false }).limit(10),
    s.from("calvings").select(`${pick},calving_date,calf_sex`).eq("created_by", context.userId).order("created_at", { ascending: false }).limit(10),
    s.from("milk_tests").select(`${pick},test_date,milk_kg,fat,protein,scc`).eq("created_by", context.userId).order("created_at", { ascending: false }).limit(10),
  ]);
  return [
    ...(i.data ?? []).map((x) => ({ at: x.created_at, animal: x.animal_id, t: `Осеменение ${x.ins_date}, бык ${x.bull ?? "—"}` })),
    ...(v.data ?? []).map((x) => ({ at: x.created_at, animal: x.animal_id, t: `Ветзапись ${x.treat_date}: ${x.diagnosis ?? ""} ${x.drug ?? ""}` })),
    ...(c.data ?? []).map((x) => ({ at: x.created_at, animal: x.animal_id, t: `Отёл ${x.calving_date} ${x.calf_sex ?? ""}` })),
    ...(m.data ?? []).map((x) => ({ at: x.created_at, animal: x.animal_id, t: `Дойка ${x.test_date}: ${x.milk_kg ?? "—"} кг, жир ${x.fat ?? "—"}, белок ${x.protein ?? "—"}, SCC ${x.scc ?? "—"}` })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 15);
});

export const herdAnalytics = get.handler(async ({ context }) => {
  const s = context.supabase;
  const { data, error } = await s.rpc("herd_monthly");
  if (error) throw new Error(error.message);
  const fields = ["inz", "name", "birth_date", "breed", "mother_id", "father", "weight_kg"] as const;
  const head = { count: "exact" as const, head: true };
  const total = await s.from("animals").select("id", head).eq("status", "в стаде");
  const missing = await Promise.all(fields.map((f) => s.from("animals").select("id", head).eq("status", "в стаде").is(f, null)));
  return {
    months: (data ?? []).map((r) => ({ ...r, milk: r.milk == null ? null : Number(r.milk), scc: r.scc == null ? null : Number(r.scc), fat: r.fat == null ? null : Number(r.fat), protein: r.protein == null ? null : Number(r.protein) })),
    total: total.count ?? 0,
    completeness: fields.map((f, i) => ({ field: f, missing: missing[i]?.count ?? 0 })),
  };
});

export const aiHerdBrief = post
  .inputValidator((x) => z.object({ months: z.array(z.record(z.string(), z.unknown())).max(200), alerts: z.array(z.record(z.string(), z.unknown())).max(60) }).parse(x))
  .handler(async ({ data, context }) => {
    if ((await rolesOf(context)).length === 0) return { error: "Нет доступа" };
    const { briefFromData } = await import("./ai.server");
    return briefFromData("Сделай сводку для руководителя фермы: тенденции надоя и качества молока по месяцам, связь с отёлами/осеменениями/лечениями, и топ животных из списка тревог, которых стоит осмотреть первыми, с причиной. До 12 пунктов.", data);
  });

export const aiCowBrief = post
  .inputValidator((x) => z.object({ id: z.number().int() }).parse(x))
  .handler(async ({ data, context }) => {
    const s = context.supabase;
    if ((await rolesOf(context)).length === 0) return { error: "Нет доступа" };
    const [a, m, i, c, v] = await Promise.all([
      s.from("animals").select("id,name,breed,birth_date,group_name,status,weight_kg").eq("id", data.id).maybeSingle(),
      s.from("milk_tests").select("test_date,milk_kg,fat,protein,scc,dim").eq("animal_id", data.id).order("test_date", { ascending: false }).limit(30),
      s.from("inseminations").select("ins_date,bull,us_result").eq("animal_id", data.id).order("ins_date", { ascending: false }).limit(10),
      s.from("calvings").select("calving_date,lactation_no,ease").eq("animal_id", data.id).order("calving_date", { ascending: false }).limit(5),
      s.from("vet_treatments").select("treat_date,diagnosis,drug").eq("animal_id", data.id).order("treat_date", { ascending: false }).limit(10),
    ]);
    if ([a, m, i, c, v].some((r) => r.error)) return { error: "Не удалось загрузить историю животного" };
    if (!a.data) return { error: "Животное не найдено" };
    const { briefFromData } = await import("./ai.server");
    return briefFromData("Проанализируй историю коровы: изменения надоя, жира/белка, соматики относительно отёлов, осеменений и лечений. Укажи, что необычно и что проверить при осмотре. До 7 пунктов.", { animal: a.data, milk: m.data, inseminations: i.data, calvings: c.data, treatments: v.data });
  });
