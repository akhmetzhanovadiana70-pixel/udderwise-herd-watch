import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Activity, Droplets, FlaskConical, CalendarDays } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { herdAnalytics, aiHerdBrief } from "@/lib/staff.functions";
import { getAlerts } from "@/lib/herd.functions";
import { GAP_LABELS } from "@/lib/herd";
import { pageMeta } from "@/lib/page-meta";
import { AiBrief } from "@/components/ai-brief";

const analyticsQuery = { queryKey: ["analytics"], queryFn: () => herdAnalytics() };
const alertsQuery = { queryKey: ["alerts"], queryFn: () => getAlerts() };
export const Route = createFileRoute("/_authenticated/analytics")({
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(analyticsQuery), context.queryClient.ensureQueryData(alertsQuery)]),
  head: () => pageMeta("Аналитика", "Динамика надоя, качества молока, отёлов и ранние сигналы отклонений продуктивности"),
  component: Analytics,
  errorComponent: () => <p role="alert">Не удалось загрузить аналитику.</p>,
  notFoundComponent: () => <p>Данные аналитики не найдены.</p>,
});
function Analytics() {
  const { data: a } = useSuspenseQuery(analyticsQuery);
  const { data: alerts } = useSuspenseQuery(alertsQuery);
  const brief = useServerFn(aiHerdBrief);
  const last = a.months.at(-1);
  const metrics = [{ label: "Средний удой", value: last?.milk ?? "—", unit: "кг / сутки", icon: Droplets }, { label: "Жир / белок", value: `${last?.fat ?? "—"} / ${last?.protein ?? "—"}`, unit: "%", icon: FlaskConical }, { label: "Требуют внимания", value: alerts.alerts.length, unit: "животных", icon: Activity }, { label: "Период контроля", value: last?.month ?? "—", unit: `${last?.tests ?? 0} контрольных доек`, icon: CalendarDays }];
  return <div className="space-y-7">
    <header><p className="eyebrow">Показатели комплекса</p><h1 className="page-title">Аналитика стада</h1></header>
    <div className="grid grid-cols-2 gap-4 border-y py-5 xl:grid-cols-4">{metrics.map((m) => <div key={m.label} className="min-w-0"><m.icon className="mb-3 size-5 text-primary" /><p className="text-xs text-muted-foreground">{m.label}</p><p className="mt-1 break-words font-mono text-2xl">{m.value}</p><p className="text-xs text-muted-foreground">{m.unit}</p></div>)}</div>
    <section><div className="mb-5 flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Динамика молочной продуктивности</h2><span className="text-xs text-muted-foreground">Средний удой · кг / сутки</span></div>{a.months.length ? <div className="h-72 w-full"><ResponsiveContainer><LineChart data={a.months} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="month" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} /><YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} /><Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", color: "var(--foreground)" }} /><Line type="monotone" dataKey="milk" name="Удой, кг" stroke="var(--primary)" strokeWidth={3} dot={false} connectNulls={false} /></LineChart></ResponsiveContainer></div> : <p className="text-muted-foreground">Контрольных доек пока нет.</p>}</section>
    <AiBrief title="AI · Сводка для руководителя" run={() => brief({ data: { months: a.months, alerts: alerts.alerts.slice(0, 60) } })} />
    <section><h2 className="mb-4 font-semibold">События и качество молока</h2><div className="overflow-x-auto border-y"><table className="w-full whitespace-nowrap text-sm"><thead><tr>{["Месяц", "Удой, кг", "Жир, %", "Белок, %", "SCC, тыс/мл", "Отёлы", "Осеменения", "Ветзаписи"].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{a.months.map((m) => <tr key={m.month}><td>{m.month}</td><td className="text-primary">{m.milk ?? "—"}</td><td>{m.fat ?? "—"}</td><td>{m.protein ?? "—"}</td><td>{m.scc ?? "—"}</td><td>{m.calvings}</td><td>{m.inseminations}</td><td>{m.treatments}</td></tr>)}</tbody></table></div></section>
    <section><h2 className="mb-4 font-semibold">Полнота паспортов</h2><div className="grid gap-x-8 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">{a.completeness.map((f) => { const pct = a.total ? Math.round((1 - f.missing / a.total) * 100) : 0; return <div key={f.field}><div className="mb-2 flex justify-between gap-2 text-sm"><span>{GAP_LABELS[f.field] ?? (f.field === "breed" ? "Порода" : f.field)}</span><span className="font-mono text-muted-foreground">{pct}%</span></div><progress max={100} value={pct} className="h-1.5 w-full" /><p className="mt-1 text-xs text-muted-foreground">Не заполнено: {f.missing}</p></div>; })}</div></section>
  </div>;
}
