import { describe, expect, it } from "vitest";
import { canEditAnimal, canWrite, RECORD_KINDS } from "@/lib/roles";

describe("Staff permissions", () => {
  it("allows managers to edit passports and add every record type", () => {
    expect(canEditAnimal(["manager"])).toBe(true);
    expect(RECORD_KINDS.every((kind) => canWrite(["manager"], kind))).toBe(true);
  });
  it("allows zootechnicians to fill passport gaps but not add departmental records", () => {
    expect(canEditAnimal(["zootechnician"])).toBe(true);
    expect(RECORD_KINDS.some((kind) => canWrite(["zootechnician"], kind))).toBe(false);
  });
  it("restricts veterinary records to the veterinarian and manager", () => {
    expect(canWrite(["veterinarian"], "treatment")).toBe(true);
    expect(canWrite(["milk_operator"], "treatment")).toBe(false);
  });
  it("restricts inseminations to the technician and manager", () => {
    expect(canWrite(["insemination_tech"], "insemination")).toBe(true);
    expect(canWrite(["veterinarian"], "insemination")).toBe(false);
  });
  it("allows maternity operators to record calvings only", () => {
    expect(canWrite(["maternity_operator"], "calving")).toBe(true);
    expect(canWrite(["maternity_operator"], "milk")).toBe(false);
  });
  it("allows milking and lab staff to save milk measurements", () => {
    expect(canWrite(["milk_operator"], "milk")).toBe(true);
    expect(canWrite(["lab_specialist"], "milk")).toBe(true);
  });
  it("denies all edits and records without a role", () => {
    expect(canEditAnimal([])).toBe(false);
    expect(RECORD_KINDS.some((kind) => canWrite([], kind))).toBe(false);
  });
});