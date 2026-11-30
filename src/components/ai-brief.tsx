import { useMutation } from "@tanstack/react-query";
import { Sparkles, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AiBrief({ run, title = "AI · Анализ продуктивности" }: { run: () => Promise<{ text: string } | { error: string }>; title?: string }) {
  const result = useMutation({ mutationFn: run });
  return <section className="border-y border-primary/25 py-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 font-semibold"><Sparkles className="size-5 text-primary" />{title}</h2>
      <Button onClick={() => result.mutate()} disabled={result.isPending} variant="secondary"><RefreshCw className={result.isPending ? "animate-spin" : ""} />{result.isPending ? "Анализируем…" : result.data ? "Обновить анализ" : "Получить AI-сводку"}</Button>
    </div>
    <p className="mt-2 text-xs text-muted-foreground">Сигналы для осмотра · не медицинский диагноз</p>
    {result.data && "text" in result.data && <div className="mt-4 whitespace-pre-wrap text-sm leading-7">{result.data.text}</div>}
    {((result.data && "error" in result.data) || result.isError) && <p role="alert" className="mt-4 text-sm text-warning">{result.data && "error" in result.data ? result.data.error : "Не удалось получить сводку. Попробуйте позже."}</p>}
  </section>;
}