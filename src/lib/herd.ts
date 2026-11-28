export const GAP_FIELDS = ["inz", "name", "mother_id", "father", "birth_date", "weight_kg"] as const;
export const GAP_LABELS: Record<(typeof GAP_FIELDS)[number], string> = { inz: "ИНЖ", name: "кличка", mother_id: "мать", father: "отец", birth_date: "дата рождения", weight_kg: "вес" };
export const GROUPS = ["Телята до 3 мес", "Тёлки 3–6 мес", "Тёлки 6–12 мес", "Тёлки случного возраста", "Нетели", "Профилакторий", "Новотельные", "Раздой", "Дойная группа 1", "Дойная группа 2", "Сухостой", "Госпиталь", "Карантин"];
export const STATUSES = ["в стаде", "продано", "выбыло", "выбраковано", "пало"];
export const fmt = (d: string | null | undefined) => (d ? d.split("-").reverse().join(".") : "—");
