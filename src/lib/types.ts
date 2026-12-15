export type Unit = "in" | "cm";
export type ProfileType = "female" | "male";

/** All measurements are stored in inches internally. */
export interface Measurements {
  // Shared
  shoulder: number;
  waist: number;
  hip: number;
  sleeve_length: number;
  round_sleeve: number;
  // Women's bodice / gown / skirt
  bust: number;
  underbust: number; // shoulder to underbust length
  shoulder_to_waist: number; // half length
  blouse_length: number;
  gown_length: number;
  bust_span?: number; // nipple to nipple
  underbust_round?: number; // tight underbust for corsets
  // Men's senator / kaftan / trouser
  neck?: number;
  chest?: number;
  top_length?: number;
  cuff?: number;
  thigh?: number; // lap
  knee?: number;
  trouser_length?: number;
  ankle?: number; // trouser base
}

export interface Client {
  client_id: string;
  full_name: string;
  phone_number: string;
  profile_type?: ProfileType;
  notes: string;
  last_updated: string;
  measurements: Measurements;
}

export type OrderStatus = "measured" | "cutting" | "sewing" | "fitting" | "ready" | "collected";
export type GarmentType =
  | "gown"
  | "blouse"
  | "corset"
  | "iro_buba"
  | "senator"
  | "agbada"
  | "trouser"
  | "other";

export interface Order {
  order_id: string;
  client_id: string;
  client_name: string;
  client_phone: string;
  title: string;
  garment_type: GarmentType;
  status: OrderStatus;
  fabric_note: string;
  fabric_yards: number;
  total_ngn: number;
  deposit_ngn: number;
  material_cost_ngn: number;
  fitting_date: string;
  due_date: string;
  notes: string;
  updated_at: string;
}

export const ORDER_STATUSES: { value: OrderStatus; label: string }[] = [
  { value: "measured", label: "Measured" },
  { value: "cutting", label: "Cutting" },
  { value: "sewing", label: "Sewing" },
  { value: "fitting", label: "Fitting" },
  { value: "ready", label: "Ready" },
  { value: "collected", label: "Collected" },
];

export const GARMENT_TYPES: { value: GarmentType; label: string; profile: ProfileType }[] = [
  { value: "gown", label: "Fitted gown / six-pieces", profile: "female" },
  { value: "corset", label: "Corset / bustier gown", profile: "female" },
  { value: "blouse", label: "Blouse and skirt", profile: "female" },
  { value: "iro_buba", label: "Iro and buba", profile: "female" },
  { value: "senator", label: "Senator / kaftan set", profile: "male" },
  { value: "agbada", label: "3-piece Agbada", profile: "male" },
  { value: "trouser", label: "Fitted trouser", profile: "male" },
  { value: "other", label: "Custom bespoke", profile: "female" },
];

export type MeasurementKey = keyof Measurements;

export interface MeasurementFieldDef {
  key: MeasurementKey;
  label: string;
  hint: string;
  min: number;
  max: number;
  optional?: boolean;
}

export const FEMALE_MEASUREMENT_FIELDS: MeasurementFieldDef[] = [
  { key: "shoulder", label: "Shoulder", hint: "Across the back, tip to tip", min: 10, max: 26 },
  { key: "bust", label: "Bust", hint: "Round the fullest part", min: 24, max: 70 },
  { key: "underbust", label: "Shoulder to underbust", hint: "From shoulder, over the bust point", min: 8, max: 22 },
  { key: "underbust_round", label: "Underbust round", hint: "Snug round the ribcage (for corsets)", min: 20, max: 60, optional: true },
  { key: "bust_span", label: "Nipple to nipple (bust span)", hint: "Across bust apexes for princess seams", min: 5, max: 14, optional: true },
  { key: "shoulder_to_waist", label: "Half length (shoulder to waist)", hint: "From shoulder to natural waist", min: 11, max: 26 },
  { key: "waist", label: "Waist", hint: "Round the natural waist", min: 20, max: 64 },
  { key: "hip", label: "Hip", hint: "Round the fullest part of the hip", min: 26, max: 76 },
  { key: "blouse_length", label: "Blouse length", hint: "Shoulder to blouse hem", min: 14, max: 36 },
  { key: "gown_length", label: "Gown length", hint: "Shoulder to gown hem", min: 30, max: 70 },
  { key: "sleeve_length", label: "Sleeve length", hint: "Shoulder tip to sleeve hem", min: 4, max: 28 },
  { key: "round_sleeve", label: "Round sleeve", hint: "Round the arm at the bicep", min: 8, max: 24 },
];

export const MALE_MEASUREMENT_FIELDS: MeasurementFieldDef[] = [
  { key: "neck", label: "Neck", hint: "Round the collar base with one finger ease", min: 12, max: 24 },
  { key: "shoulder", label: "Shoulder", hint: "Across the back, bone to bone", min: 13, max: 28 },
  { key: "chest", label: "Chest", hint: "Round the fullest part of the chest", min: 28, max: 68 },
  { key: "top_length", label: "Top / Kaftan length", hint: "Shoulder to senator or kaftan hem", min: 24, max: 56 },
  { key: "sleeve_length", label: "Sleeve length", hint: "Shoulder tip to wrist or short-sleeve hem", min: 6, max: 30 },
  { key: "round_sleeve", label: "Round sleeve (bicep)", hint: "Round the upper arm", min: 10, max: 26 },
  { key: "cuff", label: "Wrist / cuff", hint: "Round the wrist or sleeve opening", min: 6, max: 18, optional: true },
  { key: "waist", label: "Trouser waist", hint: "Where the client wears the waistband", min: 24, max: 64 },
  { key: "hip", label: "Seat / hip", hint: "Round the fullest part of the seat", min: 30, max: 72 },
  { key: "thigh", label: "Lap / thigh", hint: "Round the fullest part of the upper thigh", min: 16, max: 40 },
  { key: "knee", label: "Knee", hint: "Round the knee with ease", min: 12, max: 28, optional: true },
  { key: "trouser_length", label: "Trouser length (outseam)", hint: "Waistband to shoe break", min: 28, max: 52 },
  { key: "ankle", label: "Ankle / base", hint: "Desired trouser hem opening", min: 10, max: 24, optional: true },
];

export const MEASUREMENT_FIELDS = FEMALE_MEASUREMENT_FIELDS;

export const SAMPLE_MEASUREMENTS: Measurements = {
  shoulder: 15.5,
  bust: 36,
  underbust: 13.5,
  underbust_round: 31,
  bust_span: 7.5,
  waist: 30,
  hip: 41.5,
  blouse_length: 24,
  gown_length: 58,
  sleeve_length: 10,
  round_sleeve: 12,
  shoulder_to_waist: 15.5,
};

export const SAMPLE_MALE_MEASUREMENTS: Measurements = {
  neck: 16,
  shoulder: 18.5,
  chest: 42,
  top_length: 36,
  sleeve_length: 25,
  round_sleeve: 15,
  cuff: 9.5,
  waist: 36,
  hip: 43,
  thigh: 25,
  knee: 17,
  trouser_length: 41,
  ankle: 14.5,
  // Safe female defaults for compatibility
  bust: 42,
  underbust: 14,
  shoulder_to_waist: 17,
  blouse_length: 36,
  gown_length: 56,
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
export function fmtNaira(amount: number): string {
  const n = Math.round(Number.isFinite(amount) ? amount : 0);
  return `₦${n.toLocaleString("en-NG")}`;
}
