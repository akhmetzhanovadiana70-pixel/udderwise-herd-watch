import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, LogOut, Scale, Table2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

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
  { to: "/herd", label: "Стадо", icon: Table2 },
  { to: "/alerts", label: "Требуют внимания", icon: AlertTriangle },
  { to: "/weight", label: "Рейтинг по весу", icon: Scale },
] as const;

function Layout() {
  const { email } = Route.useRouteContext();
  const qc = useQueryClient();
  const navigate = useNavigate();
  async function out() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="min-h-screen md:grid md:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="border-b bg-sidebar md:sticky md:top-0 md:h-screen md:border-b-0 md:border-r">
        <div className="flex items-center justify-between gap-2 p-4 md:block">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary">КРС · СКО</div>
            <div className="text-lg font-semibold">Цифровой паспорт</div>
          </div>
          <button onClick={out} className="text-muted-foreground hover:text-foreground md:hidden" aria-label="Выйти"><LogOut className="size-4" /></button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} className="flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent" activeProps={{ className: "bg-sidebar-accent text-primary" }}>
              <n.icon className="size-4" />{n.label}
            </Link>
          ))}
        </nav>
        <div className="absolute bottom-0 hidden w-[220px] border-t p-4 text-xs text-muted-foreground md:block">
          <div className="truncate">{email}</div>
          <button onClick={out} className="mt-2 flex items-center gap-1.5 hover:text-foreground"><LogOut className="size-3.5" />Выйти</button>
        </div>
      </aside>
      <main className="min-w-0 p-4 md:p-8"><Outlet /></main>
    </div>
  );
}
