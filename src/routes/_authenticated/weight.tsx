import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { weightRanking } from "@/lib/herd.functions";
import { GROUPS, fmt } from "@/lib/herd";

export const Route = createFileRoute("/_authenticated/weight")({
  head: () => ({ meta: [{ title: "Рейтинг по весу — Цифровой паспорт КРС" }, { name: "description", content: "Рейтинг по весу" }, { property: "og:title", content: "Рейтинг по весу" }, { property: "og:description", content: "Рейтинг по весу" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Weight,
});

function Weight() {
  const [dir, setDir] = useState("desc");
  const [group, setGroup] = useState("");
  const [active, setActive] = useState(true);
  const r = useQuery({ queryKey: ["weight", dir, group, active], queryFn: () => weightRanking({ data: { dir, group, status: active ? "active" : "all" } }) });
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Рейтинг по весу</h1>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => setDir(dir === "desc" ? "asc" : "desc")}>{dir === "desc" ? "Сначала тяжёлые" : "Сначала лёгкие"}</Button>
        <Button variant={active ? "default" : "outline"} onClick={() => setActive(!active)}>Только в стаде</Button>
        <select value={group} onChange={(e) => setGroup(e.target.value)} className="h-9 rounded-md border bg-background px-2 text-sm">
          <option value="">Все группы</option>{GROUPS.map((g) => <option key={g}>{g}</option>)}
        </select>
      </div>
      {r.data && <p className="text-sm text-warning">У {r.data.missing} животных в стаде вес не указан — внесите его в паспорте.</p>}
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left text-muted-foreground"><tr>{["#", "Инв. №", "Кличка", "Группа", "Вес, кг", "Дата взвешивания"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody>{r.data?.rows.map((a, i) => (
            <tr key={a.id} className="border-t">
              <td className="px-3 py-2 font-mono text-muted-foreground">{i + 1}</td>
              <td className="px-3 py-2 font-mono"><Link to="/cows/$id" params={{ id: String(a.id) }} className="text-primary hover:underline">{a.id}</Link></td>
              <td className="px-3 py-2">{a.name ?? "—"}</td><td className="px-3 py-2">{a.group_name ?? "—"}</td>
              <td className="px-3 py-2 font-mono text-lg">{a.weight_kg}</td><td className="px-3 py-2">{fmt(a.weight_date)}</td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
