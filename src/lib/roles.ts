export const ROLES = ["manager", "zootechnician", "veterinarian", "insemination_tech", "maternity_operator", "lab_specialist", "milk_operator"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABELS: Record<Role, string> = {
  manager: "Руководитель",
  zootechnician: "Зоотехник",
  veterinarian: "Ветврач",
  insemination_tech: "Техник-осеменатор",
  maternity_operator: "Оператор родильного отделения",
  lab_specialist: "Лаборант",
  milk_operator: "Оператор доения",
};
export const RECORD_KINDS = ["insemination", "treatment", "calving", "milk"] as const;
export type RecordKind = (typeof RECORD_KINDS)[number];
/** Which roles may add each kind of record. Mirrors the database policies. */
export const WRITERS: Record<RecordKind, Role[]> = {
  insemination: ["manager", "insemination_tech"],
  treatment: ["manager", "veterinarian"],
  calving: ["manager", "maternity_operator"],
  milk: ["manager", "milk_operator", "lab_specialist"],
};
export const KIND_LABELS: Record<RecordKind, string> = { insemination: "Осеменение", treatment: "Ветзапись / лечение / вакцинация", calving: "Отёл", milk: "Контрольная дойка / лаборатория" };
export const canWrite = (roles: readonly string[], kind: RecordKind) => WRITERS[kind].some((r) => roles.includes(r));
export const canEditAnimal = (roles: readonly string[]) => roles.includes("manager") || roles.includes("zootechnician");
export const canRemoveRole = (actorId: string, targetId: string, role: Role) => actorId !== targetId || role !== "manager";
