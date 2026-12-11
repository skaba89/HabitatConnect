/**
 * Offline Guinée administrative geography for the cadastral SIG shell.
 * Simplified SVG paths (institutional choropleth) — no external tiles/keys.
 */

export type GuineaRegionId =
  | "boke"
  | "conakry"
  | "faranah"
  | "kankan"
  | "kindia"
  | "labe"
  | "mamou"
  | "nzerekore";

export type GuineaRegion = {
  id: GuineaRegionId;
  name: string;
  /** SVG path in viewBox 0 0 860 720 */
  path: string;
  /** Approximate centroid for marker placement */
  cx: number;
  cy: number;
};

/** Eight régions administratives — contours stylisés, lisibles à l’écran. */
export const GUINEA_REGIONS: GuineaRegion[] = [
  {
    id: "boke",
    name: "Boké",
    path: "M48 210 L95 155 L150 125 L210 118 L248 145 L255 195 L230 250 L195 295 L145 310 L95 290 L60 255 Z",
    cx: 155,
    cy: 210,
  },
  {
    id: "conakry",
    name: "Conakry",
    path: "M118 318 L148 305 L168 322 L155 348 L128 345 Z",
    cx: 142,
    cy: 328,
  },
  {
    id: "kindia",
    name: "Kindia",
    path: "M195 295 L248 250 L310 235 L355 270 L350 340 L310 390 L255 410 L200 395 L168 350 L168 322 L195 295 Z",
    cx: 270,
    cy: 325,
  },
  {
    id: "mamou",
    name: "Mamou",
    path: "M310 235 L390 210 L450 235 L460 295 L430 350 L355 370 L350 340 L355 270 Z",
    cx: 400,
    cy: 290,
  },
  {
    id: "labe",
    name: "Labé",
    path: "M248 145 L320 105 L410 95 L470 130 L490 185 L450 235 L390 210 L310 235 L255 195 Z",
    cx: 370,
    cy: 165,
  },
  {
    id: "faranah",
    name: "Faranah",
    path: "M450 235 L490 185 L560 175 L620 210 L635 280 L600 340 L530 360 L460 345 L430 350 L460 295 Z",
    cx: 545,
    cy: 270,
  },
  {
    id: "kankan",
    name: "Kankan",
    path: "M490 130 L580 95 L680 110 L760 160 L790 230 L770 300 L700 340 L635 280 L620 210 L560 175 L490 185 Z",
    cx: 650,
    cy: 210,
  },
  {
    id: "nzerekore",
    name: "Nzérékoré",
    path: "M430 350 L460 345 L530 360 L600 340 L700 340 L740 400 L720 480 L650 540 L560 555 L480 520 L440 450 L420 390 Z",
    cx: 580,
    cy: 430,
  },
];

export const REGION_BY_ID = Object.fromEntries(
  GUINEA_REGIONS.map((r) => [r.id, r]),
) as Record<GuineaRegionId, GuineaRegion>;

/** Commune / préfecture → région (contexte Guinée). */
const COMMUNE_REGION: Record<string, GuineaRegionId> = {
  // Conakry
  kaloum: "conakry",
  dixinn: "conakry",
  matam: "conakry",
  ratoma: "conakry",
  matoto: "conakry",
  conakry: "conakry",
  // Kindia
  kindia: "kindia",
  coyah: "kindia",
  dubreka: "kindia",
  dubréka: "kindia",
  forecariah: "kindia",
  forécariah: "kindia",
  telimele: "kindia",
  télimélé: "kindia",
  // Boké
  boke: "boke",
  boké: "boke",
  boffa: "boke",
  fria: "boke",
  goual: "boke",
  koundara: "boke",
  // Mamou
  mamou: "mamou",
  dalaba: "mamou",
  pita: "mamou",
  // Labé
  labe: "labe",
  labé: "labe",
  koubia: "labe",
  lelouma: "labe",
  mali: "labe",
  togue: "labe",
  togué: "labe",
  // Faranah
  faranah: "faranah",
  dabola: "faranah",
  dinguiraye: "faranah",
  kissidougou: "faranah",
  // Kankan
  kankan: "kankan",
  kerouane: "kankan",
  kérouane: "kankan",
  kouroussa: "kankan",
  mandiana: "kankan",
  siguiri: "kankan",
  // Nzérékoré
  nzerekore: "nzerekore",
  nzérékoré: "nzerekore",
  beyla: "nzerekore",
  guéckédou: "nzerekore",
  gueckedou: "nzerekore",
  lola: "nzerekore",
  macenta: "nzerekore",
  yomou: "nzerekore",
};

const REGION_NAME_ALIASES: Record<string, GuineaRegionId> = {
  boké: "boke",
  boke: "boke",
  conakry: "conakry",
  faranah: "faranah",
  kankan: "kankan",
  kindia: "kindia",
  labé: "labe",
  labe: "labe",
  mamou: "mamou",
  nzérékoré: "nzerekore",
  nzerekore: "nzerekore",
};

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function resolveRegionId(
  commune: string,
  programRegion?: string | null,
): GuineaRegionId {
  if (programRegion) {
    const fromRegion = REGION_NAME_ALIASES[normalize(programRegion)];
    if (fromRegion) return fromRegion;
  }
  const key = normalize(commune);
  if (COMMUNE_REGION[key]) return COMMUNE_REGION[key];
  // Fallback: match region name embedded in commune string
  for (const [alias, id] of Object.entries(REGION_NAME_ALIASES)) {
    if (key.includes(alias)) return id;
  }
  return "conakry";
}

/** Deterministic jitter so markers in the same commune do not stack. */
export function parcelMarkerPosition(
  parcelId: string,
  regionId: GuineaRegionId,
): { x: number; y: number } {
  const region = REGION_BY_ID[regionId];
  let hash = 0;
  for (let i = 0; i < parcelId.length; i += 1) {
    hash = (hash * 31 + parcelId.charCodeAt(i)) | 0;
  }
  const angle = ((hash >>> 0) % 360) * (Math.PI / 180);
  const radius = 12 + ((hash >>> 8) % 28);
  return {
    x: region.cx + Math.cos(angle) * radius,
    y: region.cy + Math.sin(angle) * radius * 0.85,
  };
}

export const PARCEL_STATUS_OPTIONS = [
  { value: "all", label: "Tous les statuts" },
  { value: "identified", label: "Identifiée" },
  { value: "secured", label: "Sécurisée" },
  { value: "titled", label: "Titré" },
  { value: "disputed", label: "Litigieuse" },
  { value: "released", label: "Libérée" },
] as const;

export const STATUS_MAP_COLOR: Record<string, string> = {
  identified: "var(--sig-status-identified)",
  secured: "var(--sig-status-secured)",
  titled: "var(--sig-status-titled)",
  disputed: "var(--sig-status-disputed)",
  released: "var(--sig-status-released)",
};
