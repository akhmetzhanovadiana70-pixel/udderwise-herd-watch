import { describe, expect, it } from "vitest";
import { canEditAnimal, canWrite, canRemoveRole, RECORD_KINDS } from "@/lib/roles";

describe("Staff permissions", () => {
  it("prevents a manager removing their own manager role", () => {
    expect(canRemoveRole("self", "self", "manager")).toBe(false);
    expect(canRemoveRole("self", "other", "manager")).toBe(true);
  });
  it("allows a manager to remove their own departmental roles", () => {
    expect(canRemoveRole("self", "self", "lab_specialist")).toBe(true);
    expect(canRemoveRole("self", "self", "veterinarian")).toBe(true);
  });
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