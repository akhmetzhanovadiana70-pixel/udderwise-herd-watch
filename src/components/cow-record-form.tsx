import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Save, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addRecord, type RecordInput } from "@/lib/staff.functions";
import { canWrite, KIND_LABELS, RECORD_KINDS, type RecordKind } from "@/lib/roles";

const fields: Record<RecordKind, { key: string; label: string; type?: string; required?: boolean }[]> = {
  insemination: [{ key: "bull", label: "Бык", required: true }, { key: "technician", label: "Техник" }, { key: "method", label: "Метод" }],
  treatment: [{ key: "diagnosis", label: "Симптомы / мероприятие", required: true }, { key: "drug", label: "Препарат" }, { key: "dose", label: "Доза" }, { key: "route", label: "Способ введения" }, { key: "course_days", label: "Курс, дней", type: "number" }, { key: "milk_withdrawal_days", label: "Ограничение молока, дней", type: "number" }, { key: "vet", label: "Ветврач" }],
  calving: [{ key: "ease", label: "Течение отёла" }, { key: "calf_sex", label: "Пол телёнка" }, { key: "calf_weight", label: "Вес телёнка, кг", type: "number" }, { key: "calf_id", label: "Инв. № телёнка", type: "number" }, { key: "note", label: "Примечание" }],
  milk: [{ key: "milk_kg", label: "Удой, кг", type: "number" }, { key: "fat", label: "Жир, %", type: "number" }, { key: "protein", label: "Белок, %", type: "number" }, { key: "scc", label: "Соматические клетки, тыс/мл", type: "number" }],
};

export function CowRecordForm({ animalId, roles }: { animalId: number; roles: readonly string[] }) {
  const allowed = RECORD_KINDS.filter((k) => canWrite(roles, k));
  const [kind, setKind] = useState<RecordKind | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const save = useServerFn(addRecord);
  const qc = useQueryClient();
  const mutation = useMutation({ mutationFn: save, onSuccess: async (r) => {
    if (!r.ok) { toast.error(r.error); return; }
    toast.success("Запись сохранена"); setKind(null); setValues({});
    await Promise.all([qc.invalidateQueries({ queryKey: ["cow", animalId] }), qc.invalidateQueries({ queryKey: ["analytics"] }), qc.invalidateQueries({ queryKey: ["alerts"] }), qc.invalidateQueries({ queryKey: ["recent"] })]);
  }, onError: () => toast.error("Не удалось сохранить. Проверьте данные и доступ.") });
  if (!allowed.length) return null;
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!kind) return;
    const text = (key: string) => values[key] ?? "";
    const number = (key: string) => text(key).trim() ? Number(text(key)) : null;
    const base = { animal_id: animalId };
    const date = text("date");
    let record: RecordInput;
    if (kind === "insemination") record = { ...base, kind, ins_date: date, bull: text("bull"), technician: text("technician"), method: text("method") };
    else if (kind === "treatment") record = { ...base, kind, treat_date: date, diagnosis: text("diagnosis"), drug: text("drug"), dose: text("dose"), route: text("route"), course_days: number("course_days"), milk_withdrawal_days: number("milk_withdrawal_days"), vet: text("vet") };
    else if (kind === "calving") record = { ...base, kind, calving_date: date, ease: text("ease"), calf_sex: text("calf_sex"), calf_weight: number("calf_weight"), calf_id: number("calf_id"), note: text("note") };
    else record = { ...base, kind, test_date: date, milk_kg: number("milk_kg"), fat: number("fat"), protein: number("protein"), scc: number("scc") };
    mutation.mutate({ data: record });
  }
  return <section className="border-t pt-5">
    <h2 className="mb-3 flex items-center gap-2 font-semibold"><Plus className="size-4 text-primary" />Новая запись</h2>
    <div className="flex flex-wrap gap-2">{allowed.map((k) => <Button key={k} variant={kind === k ? "default" : "outline"} onClick={() => { setKind(k); setValues({ date: new Date().toISOString().slice(0, 10) }); }}>{KIND_LABELS[k]}</Button>)}</div>
    {kind && <form onSubmit={submit} className="mt-4 grid gap-4 rounded-lg border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3">
      <div className="space-y-2"><Label htmlFor="record-date">Дата</Label><Input id="record-date" type="date" required max={new Date().toISOString().slice(0, 10)} value={values["date"] ?? ""} onChange={(e) => setValues({ ...values, date: e.target.value })} /></div>
      {fields[kind].map((f) => <div key={f.key} className="space-y-2"><Label htmlFor={`record-${f.key}`}>{f.label}</Label><Input id={`record-${f.key}`} type={f.type ?? "text"} required={f.required ?? false} min={f.type === "number" ? 0 : undefined} step={f.type === "number" ? "any" : undefined} value={values[f.key] ?? ""} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} /></div>)}
      <div className="flex gap-2 sm:col-span-2 lg:col-span-3"><Button type="submit" disabled={mutation.isPending}><Save />{mutation.isPending ? "Сохраняем…" : "Сохранить запись"}</Button><Button type="button" variant="ghost" disabled={mutation.isPending} onClick={() => setKind(null)}>Отмена</Button></div>
    </form>}
  </section>;
}