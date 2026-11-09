import type { LengthUnit } from "./types";

const METRES_PER_INCH = 0.0254;
const SQ_FEET_PER_SQ_METRE = 10.7639;

export function formatLength(metres: number, unit: LengthUnit): string {
  if (unit === "metric") return `${metres.toFixed(2)} m`;
  const totalInches = Math.round(Math.abs(metres) / METRES_PER_INCH);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  const sign = metres < 0 ? "-" : "";
  if (feet === 0) return `${sign}${inches}″`;
  return `${sign}${feet}′ ${inches}″`;
}

export function formatArea(squareMetres: number, unit: LengthUnit): string {
  if (unit === "metric") return `${squareMetres.toFixed(1)} m²`;
  return `${Math.round(squareMetres * SQ_FEET_PER_SQ_METRE)} ft²`;
}

/** Value shown in numeric inputs: metres for metric, decimal inches for imperial. */
export function toInputValue(metres: number, unit: LengthUnit): number {
  return unit === "metric" ? Number(metres.toFixed(3)) : Number((metres / METRES_PER_INCH).toFixed(1));
}

export function fromInputValue(value: number, unit: LengthUnit): number {
  return unit === "metric" ? value : value * METRES_PER_INCH;
}

export const inputUnitLabel = (unit: LengthUnit) => (unit === "metric" ? "m" : "in");

const FEET_INCHES = /^(?:(\d+(?:\.\d+)?)\s*(?:'|′|ft|feet))?\s*(?:(\d+(?:\.\d+)?)\s*(?:"|″|in|inches)?)?$/;

/**
 * Parses free-form lengths such as `3.2`, `320cm`, `2.4 m`, `10'`, `10' 6"`,
 * `10ft 6in` or `126in`. Bare numbers use the current unit (metres or feet).
 * Returns metres, or null for unparseable or non-positive input.
 */
export function parseLength(text: string, unit: LengthUnit): number | null {
  const input = text.trim().toLowerCase();
  if (!input) return null;

  const metric = /^(\d+(?:\.\d+)?)\s*(mm|cm|m)$/.exec(input);
  if (metric) {
    const value = Number(metric[1]);
    const factor = { mm: 0.001, cm: 0.01, m: 1 }[metric[2] as "mm" | "cm" | "m"];
    return positive(value * factor);
  }

  if (/^\d+(?:\.\d+)?$/.test(input)) {
    const value = Number(input);
    return positive(unit === "metric" ? value : value * 12 * METRES_PER_INCH);
  }

  const imperial = FEET_INCHES.exec(input);
  if (imperial && (imperial[1] || imperial[2])) {
    const feet = Number(imperial[1] ?? 0);
    const inches = Number(imperial[2] ?? 0);
    return positive((feet * 12 + inches) * METRES_PER_INCH);
  }
  return null;
}

function positive(value: number): number | null {
  return Number.isFinite(value) && value > 0 ? value : null;
}
