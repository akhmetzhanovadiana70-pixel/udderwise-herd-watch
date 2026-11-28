import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { herdSummary, listAnimals } from "@/lib/herd.functions";
import { GAP_FIELDS, GAP_LABELS, fmt } from "@/lib/herd";

export const Route = createFileRoute("/_authenticated/herd")({
  head: () => ({ meta: [{ title: "Стадо — Цифровой паспорт КРС" }, { name: "description", content: "Стадо" }, { property: "og:title", content: "Стадо" }, { property: "og:description", content: "Стадо" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Herd,
});

function Herd() {
  const [q, setQ] = useState("");
  const [gaps, setGaps] = useState(false);
  const [active, setActive] = useState(true);
  const [page, setPage] = useState(0);
  const sum = useQuery({ queryKey: ["summary"], queryFn: () => herdSummary() });
  const list = useQuery({ queryKey: ["animals", q, gaps, active, page], queryFn: () => listAnimals({ data: { q, gaps, status: active ? "active" : "all", page } }) });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Стадо</h1>
      {sum.data && (
        <div className="grid gap-3 sm:grid-cols-[repeat(auto-fill,minmax(160px,1fr))]">
          <div className="rounded-lg border bg-card p-4"><div className="text-xs text-muted-foreground">В стаде</div><div className="font-mono text-2xl">{sum.data.total}</div></div>
          <button onClick={() => { setGaps(true); setPage(0); }} className="rounded-lg border border-warning/40 bg-card p-4 text-left"><div className="text-xs text-muted-foreground">Неполная история</div><div className="font-mono text-2xl text-warning">{sum.data.incomplete}</div></button>
          {sum.data.groups.map(([g, n]) => <div key={g} className="rounded-lg border bg-card p-4"><div className="truncate text-xs text-muted-foreground">{g}</div><div className="font-mono text-xl">{n}</div></div>)}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Input placeholder="Инв. №, ИНЖ или кличка" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} className="max-w-xs" />
        <Button variant={gaps ? "default" : "outline"} onClick={() => { setGaps(!gaps); setPage(0); }}>Только с пробелами</Button>
        <Button variant={active ? "default" : "outline"} onClick={() => { setActive(!active); setPage(0); }}>Только в стаде</Button>
      </div>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left text-muted-foreground"><tr>{["Инв. №", "ИНЖ", "Кличка", "Пол", "Рождена", "Группа", "Статус", "Вес, кг", "Не заполнено"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {list.data?.rows.map((a) => {
              const miss = GAP_FIELDS.filter((f) => a[f] == null);
              return (
                <tr key={a.id} className="border-t hover:bg-accent/40">
                  <td className="px-3 py-2 font-mono"><Link to="/cows/$id" params={{ id: String(a.id) }} className="text-primary hover:underline">{a.id}</Link></td>
                  <td className="px-3 py-2 font-mono text-xs">{a.inz ?? "—"}</td><td className="px-3 py-2">{a.name ?? "—"}</td><td className="px-3 py-2">{a.sex}</td>
                  <td className="px-3 py-2">{fmt(a.birth_date)}</td><td className="px-3 py-2">{a.group_name ?? "—"}</td><td className="px-3 py-2">{a.status}</td>
                  <td className="px-3 py-2 font-mono">{a.weight_kg ?? "—"}</td>
                  <td className="px-3 py-2 text-xs text-warning">{miss.map((f) => GAP_LABELS[f]).join(", ")}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Назад</Button>
        <span>Стр. {page + 1} из {Math.max(1, Math.ceil((list.data?.count ?? 0) / 50))} · {list.data?.count ?? 0} животных</span>
        <Button variant="outline" size="sm" disabled={(page + 1) * 50 >= (list.data?.count ?? 0)} onClick={() => setPage(page + 1)}>Далее</Button>
      </div>
    </div>
  );
}
