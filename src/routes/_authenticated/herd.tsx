import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Search, ArrowLeft, ArrowRight, ListFilter, ClipboardCheck, Activity, Scale } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { herdSummary, listAnimals } from "@/lib/herd.functions";
import { GAP_FIELDS, GAP_LABELS, fmt } from "@/lib/herd";
import { pageMeta } from "@/lib/page-meta";

type SearchState = { q?: string; gaps?: boolean; active?: boolean; page?: number };
const summaryQuery = { queryKey: ["summary"], queryFn: () => herdSummary() };
const animalsQuery = (s: SearchState) => ({ queryKey: ["animals", s.q ?? "", s.gaps ?? false, s.active ?? true, s.page ?? 0], queryFn: () => listAnimals({ data: { q: s.q ?? "", gaps: s.gaps ?? false, status: s.active === false ? "all" : "active", page: s.page ?? 0 } }) });
export const Route = createFileRoute("/_authenticated/herd")({
  validateSearch: (s: Record<string, unknown>): SearchState => ({ q: typeof s["q"] === "string" ? s["q"] : "", gaps: s["gaps"] === true || s["gaps"] === "true", active: s["active"] !== false && s["active"] !== "false", page: Math.max(0, Math.floor(Number(s["page"]) || 0)) }),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => Promise.all([context.queryClient.ensureQueryData(summaryQuery), context.queryClient.ensureQueryData(animalsQuery(deps))]),
  head: () => pageMeta("Стадо", "Реестр животных, поиск паспортов и контроль полноты данных молочного комплекса"),
  component: Herd,
  errorComponent: () => <p role="alert">Не удалось загрузить стадо.</p>,
  notFoundComponent: () => <p>Животные не найдены.</p>,
});
function Herd() {
  const s = Route.useSearch();
  const nav = Route.useNavigate();
  const update = (change: SearchState) => nav({ search: (prev) => ({ ...prev, ...change }), replace: true });
  const { data: sum } = useSuspenseQuery(summaryQuery);
  const { data: list } = useSuspenseQuery(animalsQuery(s));
  const page = s.page ?? 0;
  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">Единый реестр животных</p><h1 className="page-title">Стадо</h1></div><Button asChild variant="outline"><Link to="/analytics"><Activity />Аналитика стада<ArrowRight /></Link></Button></header>
    <div className="grid grid-cols-2 gap-5 border-y py-5 xl:grid-cols-4">
      <div><p className="text-xs text-muted-foreground">Животных в стаде</p><p className="mt-2 font-mono text-4xl">{sum.total}</p><span className="mt-2 inline-flex items-center gap-1 text-xs text-success"><span className="size-1.5 rounded-full bg-success" />Активное поголовье</span></div>
      <div><p className="text-xs text-muted-foreground">Неполные паспорта</p><p className="mt-2 font-mono text-4xl text-warning">{sum.incomplete}</p><Button variant="link" size="sm" className="h-auto px-0 py-1 text-warning" onClick={() => update({ gaps: true, page: 0 })}>Проверить пробелы<ArrowRight /></Button></div>
      <div><p className="text-xs text-muted-foreground">Полнота реестра</p><p className="mt-2 font-mono text-4xl text-primary">{sum.total ? Math.round((1 - sum.incomplete / sum.total) * 100) : 0}<span className="text-xl">%</span></p><span className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground"><ClipboardCheck className="size-3" />Основные поля паспорта</span></div>
      <div><p className="text-xs text-muted-foreground">Групп животных</p><p className="mt-2 font-mono text-4xl">{sum.groups.length}</p><Button asChild variant="link" size="sm" className="h-auto px-0 py-1"><Link to="/weight"><Scale />Рейтинг по весу</Link></Button></div>
    </div>
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">{sum.groups.map(([g, n]) => <span key={g} className="text-muted-foreground">{g} <strong className="ml-1 font-mono text-foreground">{n}</strong></span>)}</div>
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="relative w-full sm:max-w-xs"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input aria-label="Поиск животных" placeholder="Инв. №, ИНЖ или кличка" value={s.q ?? ""} onChange={(e) => update({ q: e.target.value, page: 0 })} className="pl-9" /></div><div className="flex flex-wrap gap-2"><Button variant={s.gaps ? "default" : "outline"} onClick={() => update({ gaps: !s.gaps, page: 0 })}><ListFilter />С пробелами</Button><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.active !== false} onChange={(e) => update({ active: e.target.checked, page: 0 })} className="accent-primary" />Только в стаде</label></div></div>
    <div className="overflow-x-auto border-y"><table className="w-full text-sm"><thead><tr>{["Инв. №", "ИНЖ", "Кличка", "Пол", "Рождена", "Группа", "Статус", "Вес, кг", "Не заполнено"].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{list.rows.map((a) => { const miss = GAP_FIELDS.filter((f) => a[f] == null); return <tr key={a.id}><td className="font-mono"><Link to="/cows/$id" params={{ id: String(a.id) }} className="text-primary hover:underline">{a.id}</Link></td><td className="font-mono text-xs">{a.inz ?? "—"}</td><td>{a.name ?? "—"}</td><td>{a.sex}</td><td className="whitespace-nowrap">{fmt(a.birth_date)}</td><td>{a.group_name ?? "—"}</td><td><span className="whitespace-nowrap text-xs text-success">{a.status}</span></td><td className="font-mono">{a.weight_kg ?? "—"}</td><td className="min-w-36 text-xs text-warning">{miss.map((f) => GAP_LABELS[f]).join(", ") || <span className="text-success">Заполнено</span>}</td></tr>; })}</tbody></table>{!list.rows.length && <p className="py-12 text-center text-muted-foreground">Животных по вашему запросу не найдено.</p>}</div>
    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground"><span>{list.count} животных · Стр. {page + 1} из {Math.max(1, Math.ceil(list.count / 50))}</span><div className="flex gap-2"><Button aria-label="Предыдущая страница" title="Предыдущая страница" variant="outline" size="icon" disabled={page === 0} onClick={() => update({ page: page - 1 })}><ArrowLeft /></Button><Button aria-label="Следующая страница" title="Следующая страница" variant="outline" size="icon" disabled={(page + 1) * 50 >= list.count} onClick={() => update({ page: page + 1 })}><ArrowRight /></Button></div></div>
  </div>;
}
