import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getAlerts } from "@/lib/herd.functions";
import { fmt } from "@/lib/herd";

export const Route = createFileRoute("/_authenticated/alerts")({
  head: () => ({ meta: [{ title: "Требуют внимания — Цифровой паспорт КРС" }, { name: "description", content: "Требуют внимания" }, { property: "og:title", content: "Требуют внимания" }, { property: "og:description", content: "Требуют внимания" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Alerts,
});

const sev = { high: "bg-destructive/20 text-destructive", medium: "bg-warning/20 text-warning", low: "bg-muted text-muted-foreground" };

function Alerts() {
  const r = useQuery({ queryKey: ["alerts"], queryFn: () => getAlerts() });
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Требуют внимания</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">Система не ставит диагноз. Она отмечает необычные изменения удоя и показателей молока и сопоставляет их с отёлами, осеменениями и лечением, чтобы специалист вовремя осмотрел животное.</p>
        {r.data && <p className="mt-1 text-xs text-muted-foreground">Последний контроль: {fmt(r.data.today)} · отмечено {r.data.alerts.length} животных</p>}
      </div>
      {r.isLoading && <p className="text-muted-foreground">Анализируем историю удоев…</p>}
      <div className="space-y-2">
        {r.data?.alerts.map((a) => (
          <div key={a.id} className="rounded-lg border bg-card p-4">
            <div className="flex flex-wrap items-baseline gap-x-3">
              <Link to="/cows/$id" params={{ id: String(a.id) }} className="font-mono text-lg text-primary hover:underline">№ {a.id}</Link>
              <span>{a.name ?? ""}</span><span className="text-sm text-muted-foreground">{a.group ?? ""} · удой {a.lastYield} кг на {fmt(a.lastDate)}</span>
            </div>
            <ul className="mt-2 flex flex-wrap gap-2">{a.signals.map((s) => <li key={s.code} className={"rounded px-2 py-1 text-xs " + sev[s.severity]}>{s.text}</li>)}</ul>
            {a.context.length > 0 && <p className="mt-2 text-xs text-muted-foreground">Связанные события: {a.context.join(" · ")}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
