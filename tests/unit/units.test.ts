import { describe, expect, it } from "vitest";
import { formatArea, formatLength, fromInputValue, parseLength, toInputValue } from "@/lib/plan/units";

describe("formatting", () => {
  it("formats metric lengths and areas", () => {
    expect(formatLength(3.456, "metric")).toBe("3.46 m");
    expect(formatArea(12.345, "metric")).toBe("12.3 m²");
  });

  it("formats imperial lengths in feet and inches", () => {
    expect(formatLength(3.048, "imperial")).toBe("10′ 0″");
    expect(formatLength(3.2, "imperial")).toBe("10′ 6″");
    expect(formatLength(0.2, "imperial")).toBe("8″");
    expect(formatArea(10, "imperial")).toBe("108 ft²");
  });

  it("round-trips numeric input values", () => {
    expect(toInputValue(1.2346, "metric")).toBe(1.235);
    expect(toInputValue(0.9, "imperial")).toBe(35.4);
    expect(fromInputValue(36, "imperial")).toBeCloseTo(0.9144);
  });
});

describe("parsing", () => {
  it.each([
    ["3.2", "metric", 3.2],
    ["320cm", "metric", 3.2],
    ["2.4 m", "metric", 2.4],
    ["900 mm", "metric", 0.9],
    ["10", "imperial", 3.048],
    ["10'", "imperial", 3.048],
    ["10' 6\"", "imperial", 3.2004],
    ["10ft 6in", "imperial", 3.2004],
    ["126in", "metric", 3.2004],
  ] as const)("parses %s (%s)", (text, unit, metres) => {
    expect(parseLength(text, unit)).toBeCloseTo(metres, 4);
  });

  it.each(["", "abc", "0", "-3", "3 parsecs"])("rejects %j", (text) => {
    expect(parseLength(text, "metric")).toBeNull();
  });
});
