import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Users, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { getMe, listStaff, setRole } from "@/lib/staff.functions";
import { ROLES, ROLE_LABELS, canRemoveRole } from "@/lib/roles";
import { pageMeta } from "@/lib/page-meta";

const meQuery = { queryKey: ["me"], queryFn: () => getMe() };
const staffQuery = { queryKey: ["staff"], queryFn: () => listStaff() };
export const Route = createFileRoute("/_authenticated/staff")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (me.roles.includes("manager")) await context.queryClient.ensureQueryData(staffQuery);
  },
  head: () => pageMeta("Сотрудники", "Команда молочного комплекса, роли сотрудников и внесённые записи"),
  component: Staff,
  errorComponent: () => <p role="alert">Не удалось загрузить сотрудников.</p>,
  notFoundComponent: () => <p>Сотрудник не найден.</p>,
});
function Staff() {
  const { data: me } = useSuspenseQuery(meQuery);
  if (!me.roles.includes("manager")) return <div className="space-y-3"><ShieldCheck className="size-8 text-warning" /><h1 className="text-2xl font-semibold">Доступ ограничен</h1><p className="text-muted-foreground">Управление сотрудниками доступно руководителю.</p></div>;
  return <Team userId={me.userId} />;
}
function Team({ userId }: { userId: string }) {
  const qc = Route.useRouteContext().queryClient;
  const { data: staff } = useSuspenseQuery(staffQuery);
  const change = useServerFn(setRole);
  const mutation = useMutation({ mutationFn: change, onSuccess: async () => { toast.success("Роли обновлены"); await Promise.all([qc.invalidateQueries({ queryKey: ["staff"] }), qc.invalidateQueries({ queryKey: ["me"] })]); }, onError: () => toast.error("Не удалось изменить роль") });
  return <div className="space-y-6">
    <header className="flex items-end justify-between"><div><p className="eyebrow">Управление доступом</p><h1 className="page-title">Сотрудники</h1></div><div className="flex items-center gap-2 text-muted-foreground"><Users className="size-5" /><span>{staff.length}</span></div></header>
    <div className="divide-y border-y">{staff.map((u) => <article key={u.id} className="py-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><h2 className="break-words font-semibold">{u.full_name || u.email || "Сотрудник"}{u.id === userId && <span className="ml-2 text-xs text-primary">Вы</span>}</h2><p className="break-all text-sm text-muted-foreground">{u.email}</p></div><span className="text-xs text-muted-foreground">Записей за 30 дней: <strong className="text-foreground">{Object.values(u.activity).reduce((a, b) => a + b, 0)}</strong></span></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{ROLES.map((role) => <label key={role} className="flex items-start gap-2 text-sm"><Checkbox aria-label={`${ROLE_LABELS[role]}: ${u.email ?? u.id}`} checked={u.roles.includes(role)} disabled={mutation.isPending || (u.roles.includes(role) && !canRemoveRole(userId, u.id, role))} onCheckedChange={(checked) => mutation.mutate({ data: { userId: u.id, role, on: checked === true } })} /><span>{ROLE_LABELS[role]}</span></label>)}</div>
      {!u.roles.length && <p className="mt-3 text-xs text-warning">Ожидает назначения роли · данные стада недоступны</p>}
    </article>)}</div>
  </div>;
}
