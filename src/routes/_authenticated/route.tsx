import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, LogOut, Scale, Table2, ChartNoAxesCombined, Users, Hexagon, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { getMe } from "@/lib/staff.functions";
import { ROLE_LABELS } from "@/lib/roles";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    return { email: data.user.email ?? "" };
  },
  component: Layout,
});

const nav = [
  { to: "/analytics", label: "Аналитика", icon: ChartNoAxesCombined },
  { to: "/herd", label: "Стадо", icon: Table2 },
  { to: "/alerts", label: "Требуют внимания", icon: AlertTriangle },
  { to: "/weight", label: "Рейтинг по весу", icon: Scale },
] as const;

function Layout() {
  const { email } = Route.useRouteContext();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const me = useQuery({ queryKey: ["me"], queryFn: () => getMe() });
  async function out() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="border-b bg-sidebar md:sticky md:top-0 md:h-screen md:border-b-0 md:border-r">
        <div className="flex items-center justify-between gap-2 p-4 md:p-6">
          <div>
            <div className="mb-2 flex items-center gap-2 text-primary"><Hexagon className="size-6" /><span className="font-mono text-xs">КРС / СКО</span></div>
            <div className="text-lg font-semibold leading-tight">Цифровой<br className="hidden md:block" /> паспорт</div>
          </div>
          <Button variant="ghost" size="icon" onClick={out} className="md:hidden" aria-label="Выйти"><LogOut /></Button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} className="flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent" activeProps={{ className: "bg-sidebar-accent text-primary" }}>
              <n.icon className="size-4" />{n.label}
            </Link>
          ))}
          {me.data?.roles.includes("manager") && <Link to="/staff" className="flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent" activeProps={{ className: "bg-sidebar-accent text-primary" }}><Users className="size-4" />Сотрудники</Link>}
        </nav>
        <div className="absolute bottom-0 hidden w-[240px] border-t p-5 text-xs text-muted-foreground md:block">
          <div className="mb-3 flex items-start gap-2 text-primary"><ShieldCheck className="size-4 shrink-0" /><span>{me.data?.roles.map((r) => ROLE_LABELS[r]).join(" · ") || "Ожидает назначения роли"}</span></div>
          <div className="truncate">{email}</div>
          <Button variant="ghost" size="sm" onClick={out} className="mt-2 px-0"><LogOut />Выйти</Button>
        </div>
      </aside>
      <main className="min-w-0"><div className="hidden items-center justify-between border-b px-8 py-3 text-xs text-muted-foreground md:flex"><span>Молочный комплекс / Северный Казахстан</span><span className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-success" />{me.data ? "Сессия активна" : "Подключение…"}</span></div><div className="mx-auto max-w-[1500px] p-4 md:p-8">{me.data && !me.data.roles.length ? <div className="space-y-3 py-12"><ShieldCheck className="size-9 text-warning" /><h1 className="text-2xl font-semibold">Ожидает назначения роли</h1><p className="text-muted-foreground">Руководитель должен предоставить вам доступ к данным стада.</p></div> : <Outlet />}</div></main>
    </div>
  );
}
