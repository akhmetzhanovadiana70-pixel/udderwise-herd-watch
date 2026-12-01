import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getAnimal, updateAnimal } from "@/lib/herd.functions";
import { GROUPS, STATUSES, fmt } from "@/lib/herd";
import { getMe, aiCowBrief } from "@/lib/staff.functions";
import { canEditAnimal } from "@/lib/roles";
import { CowRecordForm } from "@/components/cow-record-form";
import { AiBrief } from "@/components/ai-brief";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Pencil, Save } from "lucide-react";

export const Route = createFileRoute("/_authenticated/cows/$id")({
  loader: ({ context, params }) => Promise.all([context.queryClient.ensureQueryData({ queryKey: ["cow", Number(params.id)], queryFn: () => getAnimal({ data: { id: Number(params.id) } }) }), context.queryClient.ensureQueryData({ queryKey: ["me"], queryFn: () => getMe() })]),
  head: ({ params }) => ({ meta: [{ title: `Паспорт № ${params.id} — Цифровой паспорт КРС` }, { name: "description", content: "Паспорт животного" }, { property: "og:title", content: `Паспорт № ${params.id}` }, { property: "og:description", content: "Паспорт животного" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Cow,
  errorComponent: () => <p role="alert">Не удалось загрузить паспорт животного.</p>,
  notFoundComponent: () => <p>Животное не найдено.</p>,
});

type A = NonNullable<Awaited<ReturnType<typeof getAnimal>>>["animal"];
const F: [keyof A, string, string?][] = [["inz", "ИНЖ"], ["name", "Кличка"], ["sex", "Пол"], ["breed", "Порода"], ["birth_date", "Дата рождения", "date"], ["mother_id", "Мать (инв. №)", "number"], ["father", "Отец"], ["weight_kg", "Живой вес, кг", "number"], ["weight_date", "Дата взвешивания", "date"], ["note", "Примечание"]];

function Cow() {
  const { id } = Route.useParams();
  const n = Number(id);
  const qc = useQueryClient();
  const q = useSuspenseQuery({ queryKey: ["cow", n], queryFn: () => getAnimal({ data: { id: n } }) });
  const { data: me } = useSuspenseQuery({ queryKey: ["me"], queryFn: () => getMe() });
  const brief = useServerFn(aiCowBrief);
  const save = useServerFn(updateAnimal);
  const [form, setForm] = useState<Record<string, string> | null>(null);
  const m = useMutation({
    mutationFn: save,
    onSuccess: () => { toast.success("Сохранено"); setForm(null); qc.invalidateQueries(); },
    onError: () => toast.error("Не удалось сохранить — проверьте значения"),
  });
  if (!q.data) return <p>Животное № {id} не найдено.</p>;
  const { animal: a, tests, calvings, inseminations, treatments, disposals, alert } = q.data;
  const start = () => setForm(Object.fromEntries([...F.map(([k]) => [k, a[k] == null ? "" : String(a[k])]), ["group_name", a.group_name ?? ""], ["status", a.status ?? ""]]));
  const submit = () => {
    if (!form) return;
    const v = (k: string) => form[k]?.trim() || null;
    const num = (k: string) => (v(k) == null ? null : Number(v(k)));
    m.mutate({ data: { id: n, name: v("name"), inz: v("inz"), breed: v("breed"), sex: v("sex"), birth_date: v("birth_date"), mother_id: num("mother_id"), father: v("father"), group_name: v("group_name"), status: v("status"), note: v("note"), weight_kg: num("weight_kg"), weight_date: v("weight_date") } });
  };
  const timeline = [
    ...calvings.map((c) => ({ d: c.calving_date, t: `Отёл (лактация ${c.lactation_no ?? "?"}), ${c.ease ?? ""}, телёнок ${c.calf_sex ?? ""} ${c.calf_weight ? c.calf_weight + " кг" : ""}` })),
    ...inseminations.map((c) => ({ d: c.ins_date, t: `Осеменение: ${c.bull ?? "—"}${c.us_result ? ", УЗИ: " + c.us_result : ""}` })),
    ...treatments.map((c) => ({ d: c.treat_date, t: `Лечение: ${c.diagnosis ?? "—"} — ${c.drug ?? ""} ${c.dose ?? ""} (${c.vet ?? ""})` })),
    ...disposals.map((c) => ({ d: c.disp_date, t: `Выбытие: ${c.kind ?? ""}, ${c.reason ?? ""}` })),
  ].sort((x, y) => (y.d ?? "").localeCompare(x.d ?? ""));
  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="px-0"><Link to="/herd"><ArrowLeft />Стадо</Link></Button>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><div className="font-mono text-sm text-primary">Инв. № {a.id}</div><h1 className="text-3xl font-semibold">{a.name ?? "Без клички"}</h1><p className="text-sm text-muted-foreground">{a.group_name ?? "Без группы"} · {a.status}</p></div>
        {!form && canEditAnimal(me.roles) && <Button onClick={start}><Pencil />Редактировать / заполнить</Button>}
      </div>
      {alert && <div className="rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm"><div className="font-medium text-warning">Требует внимания</div><ul className="mt-1 list-disc pl-5">{alert.signals.map((s) => <li key={s.code}>{s.text}</li>)}</ul>{alert.context.length > 0 && <div className="mt-3 border-t border-warning/25 pt-3"><p className="mb-1 font-medium">События рядом с изменением удоя</p>{alert.context.map((event) => <p key={event} className="text-muted-foreground">{event}</p>)}</div>}</div>}
      {form ? (
        <div className="grid gap-4 rounded-lg border bg-card p-5 sm:grid-cols-2">
          {F.map(([k, l, t]) => <div key={k} className="space-y-1.5"><Label htmlFor={k}>{l}</Label><Input id={k} type={t ?? "text"} value={form[k] ?? ""} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></div>)}
          <div className="space-y-1.5"><Label htmlFor="g">Группа</Label><select id="g" value={form["group_name"]} onChange={(e) => setForm({ ...form, group_name: e.target.value })} className="h-9 w-full rounded-md border bg-background px-2 text-sm"><option value="">—</option>{GROUPS.map((g) => <option key={g}>{g}</option>)}</select></div>
          <div className="space-y-1.5"><Label htmlFor="s">Статус</Label><select id="s" value={form["status"]} onChange={(e) => setForm({ ...form, status: e.target.value })} className="h-9 w-full rounded-md border bg-background px-2 text-sm">{STATUSES.map((g) => <option key={g}>{g}</option>)}</select></div>
           <div className="flex gap-2 sm:col-span-2"><Button onClick={submit} disabled={m.isPending}><Save />Сохранить</Button><Button variant="outline" onClick={() => setForm(null)}>Отмена</Button></div>
        </div>
      ) : (
        <dl className="grid gap-x-6 gap-y-4 border-y py-5 text-sm sm:grid-cols-3">
          {F.map(([k, l, t]) => <div key={k}><dt className="text-muted-foreground">{l}</dt><dd className={a[k] == null ? "text-warning" : ""}>{a[k] == null ? "не заполнено" : t === "date" ? fmt(String(a[k])) : String(a[k])}</dd></div>)}
          <div><dt className="text-muted-foreground">Происхождение</dt><dd>{a.origin ?? "—"}</dd></div>
        </dl>
      )}
      <CowRecordForm animalId={n} roles={me.roles} />
      <AiBrief run={() => brief({ data: { id: n } })} />
      <section className="border-t py-5">
        <h2 className="mb-3 font-semibold">История удоев (кг/сутки)</h2>
        {tests.length ? <div className="h-64"><ResponsiveContainer><LineChart data={tests}><CartesianGrid stroke="var(--border)" /><XAxis dataKey="test_date" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} /><YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} /><Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)" }} /><Line dataKey="milk_kg" stroke="var(--primary)" dot={false} strokeWidth={2} name="Удой" /></LineChart></ResponsiveContainer></div> : <p className="text-sm text-muted-foreground">Контрольных доек нет.</p>}
      </section>
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Контрольные дойки и лаборатория</h2><span className="font-mono text-xs text-muted-foreground">Записей: {tests.length}</span></div>
        {tests.length ? <div className="overflow-x-auto border-y"><table className="w-full whitespace-nowrap text-sm"><thead><tr>{["Дата", "Удой, кг", "Жир, %", "Белок, %", "SCC, тыс/мл", "Дней после отёла"].map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead><tbody>{[...tests].reverse().map((test, index) => <tr key={`${test.test_date}-${index}`}><td className="font-mono">{fmt(test.test_date)}</td><td className="font-mono text-primary">{test.milk_kg ?? "—"}</td><td>{test.fat ?? "—"}</td><td>{test.protein ?? "—"}</td><td>{test.scc ?? "—"}</td><td>{test.dim ?? "—"}</td></tr>)}</tbody></table></div> : <p className="text-sm text-muted-foreground">Измерений пока нет.</p>}
      </section>
      <section className="border-t py-5">
        <h2 className="mb-3 font-semibold">События</h2>
        <ul className="space-y-1.5 text-sm">{timeline.map((e, i) => <li key={i} className="grid grid-cols-[90px_minmax(0,1fr)] gap-3 border-b py-3"><span className="font-mono text-muted-foreground">{fmt(e.d)}</span><span className="break-words">{e.t}</span></li>)}</ul>
        {!timeline.length && <p className="text-sm text-muted-foreground">Событий пока нет.</p>}
      </section>
    </div>
  );
}
