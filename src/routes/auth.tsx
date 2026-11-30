import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Hexagon, ArrowRight, LockKeyhole } from "lucide-react";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
  head: () => ({
    meta: [
      { title: "Вход — Цифровой паспорт КРС" },
      { name: "description", content: "Вход для сотрудников молочного комплекса" },
      { property: "og:title", content: "Вход — Цифровой паспорт КРС" },
      { property: "og:description", content: "Вход для сотрудников молочного комплекса" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function AuthPage() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) { toast.error("Не удалось войти: проверьте почту и пароль"); return; }
      nav({ to: "/herd" });
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
      setBusy(false);
      if (error) { toast.error(error.message); return; }
      if (!data.session) toast.success("Проверьте почту и подтвердите адрес");
      else nav({ to: "/herd" });
    }
  }
  async function google() {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) { toast.error("Вход через Google не удался"); return; }
    if (r.redirected) return;
    nav({ to: "/herd" });
  }

  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="mb-8">
          <div className="mb-6 flex items-center gap-2 text-primary"><Hexagon className="size-8" /><span className="font-mono text-sm">КРС / СКО</span></div>
          <h1 className="mt-2 text-4xl font-semibold leading-tight">Цифровой<br />паспорт</h1>
          <p className="mt-3 text-sm text-muted-foreground">Молочный комплекс · Северный Казахстан</p>
        </div>
        <form onSubmit={submit} className="space-y-4 border-t pt-6">
          <div className="space-y-1.5"><Label htmlFor="email">Почта</Label><Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor="pw">Пароль</Label><Input id="pw" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          <Button type="submit" className="w-full" disabled={busy}>{mode === "in" ? "Войти" : "Зарегистрироваться"}<ArrowRight /></Button>
          <Button type="button" variant="outline" className="w-full" onClick={google}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
            Продолжить с Google
          </Button>
          <Button type="button" variant="ghost" className="h-auto w-full whitespace-normal text-center text-sm text-muted-foreground" onClick={() => setMode(mode === "in" ? "up" : "in")}>
            {mode === "in" ? "Нет учётной записи? Зарегистрироваться" : "Уже есть учётная запись? Войти"}
          </Button>
        </form>
        <p className="mt-5 flex items-center justify-center gap-2 border-t pt-5 text-xs text-muted-foreground"><LockKeyhole className="size-3" />Доступ только для сотрудников комплекса</p>
      </div>
    </div>
  );
}
