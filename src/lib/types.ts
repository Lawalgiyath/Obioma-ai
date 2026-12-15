export type Unit = "in" | "cm";

/** All measurements are stored in inches internally. */
export interface Measurements {
  shoulder: number;
  bust: number;
  underbust: number; // shoulder to underbust length
  waist: number;
  hip: number;
  blouse_length: number;
  gown_length: number;
  sleeve_length: number;
  round_sleeve: number;
  shoulder_to_waist: number;
}

export interface Client {
  client_id: string;
  full_name: string;
  phone_number: string;
  notes: string;
  last_updated: string;
  measurements: Measurements;
}

export type MeasurementKey = keyof Measurements;

export const MEASUREMENT_FIELDS: {
  key: MeasurementKey;
  label: string;
  hint: string;
  min: number;
  max: number;
}[] = [
  { key: "shoulder", label: "Shoulder", hint: "Across the back, tip to tip", min: 10, max: 26 },
  { key: "bust", label: "Bust", hint: "Round the fullest part", min: 24, max: 70 },
  { key: "underbust", label: "Shoulder to underbust", hint: "From shoulder, over the bust point", min: 8, max: 22 },
  { key: "shoulder_to_waist", label: "Shoulder to waist", hint: "From shoulder to natural waist", min: 11, max: 26 },
  { key: "waist", label: "Waist", hint: "Round the natural waist", min: 20, max: 64 },
  { key: "hip", label: "Hip", hint: "Round the fullest part of the hip", min: 26, max: 76 },
  { key: "blouse_length", label: "Blouse length", hint: "Shoulder to blouse hem", min: 14, max: 36 },
  { key: "gown_length", label: "Gown length", hint: "Shoulder to gown hem", min: 30, max: 70 },
  { key: "sleeve_length", label: "Sleeve length", hint: "Shoulder tip to sleeve hem", min: 4, max: 28 },
  { key: "round_sleeve", label: "Round sleeve", hint: "Round the arm at the bicep", min: 8, max: 24 },
];

export const SAMPLE_MEASUREMENTS: Measurements = {
  shoulder: 15.5,
  bust: 36,
  underbust: 13.5,
  waist: 30,
  hip: 41.5,
  blouse_length: 24,
  gown_length: 58,
  sleeve_length: 10,
  round_sleeve: 12,
  shoulder_to_waist: 15.5,
};

export const CM_PER_IN = 2.54;

export function toUnit(inches: number, unit: Unit): number {
  return unit === "cm" ? inches * CM_PER_IN : inches;
}
export function fromUnit(value: number, unit: Unit): number {
  return unit === "cm" ? value / CM_PER_IN : value;
}
export function fmt(inches: number, unit: Unit, digits = 1): string {
  const v = toUnit(inches, unit);
  return `${Number(v.toFixed(digits))}${unit === "in" ? "″" : " cm"}`;
}
