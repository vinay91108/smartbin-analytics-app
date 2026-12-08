import {
  CampusBin,
  DayOfWeek,
  FeatureContribution,
  HourlyZoneForecast,
  PredictedBin,
  PriorityTier,
  ShiftType,
  SimulationSettings,
  ZoneCategory,
} from "@/types/smartbin";

const SHIFT_ZONE_FACTORS: Record<ShiftType, Record<ZoneCategory, number>> = {
  Morning: {
    "Campus Canteen": 0.9,
    "Main Academic Block": 1.05,
    "Student Hostels - Block A & B": 1.25,
    "Central Library": 0.8,
    "Administrative Block": 1.05,
    "Sports Complex & Ground": 0.75,
  },
  Afternoon: {
    "Campus Canteen": 1.35,
    "Main Academic Block": 1.15,
    "Student Hostels - Block A & B": 0.95,
    "Central Library": 1.0,
    "Administrative Block": 1.1,
    "Sports Complex & Ground": 0.85,
  },
  Evening: {
    "Campus Canteen": 1.05,
    "Main Academic Block": 0.65,
    "Student Hostels - Block A & B": 1.35,
    "Central Library": 0.7,
    "Administrative Block": 0.55,
    "Sports Complex & Ground": 1.3,
  },
};

const WEEKEND_DAYS: DayOfWeek[] = ["Sat", "Sun"];

const ZONE_WEEKEND_MODIFIER: Record<ZoneCategory, number> = {
  "Campus Canteen": 0.85,
  "Main Academic Block": 0.35,
  "Student Hostels - Block A & B": 1.35,
  "Central Library": 0.45,
  "Administrative Block": 0.3,
  "Sports Complex & Ground": 2.35,
};

const ZONE_FEST_MODIFIER: Record<ZoneCategory, number> = {
  "Campus Canteen": 1.45,
  "Main Academic Block": 1.4,
  "Student Hostels - Block A & B": 1.2,
  "Central Library": 1.05,
  "Administrative Block": 1.15,
  "Sports Complex & Ground": 2.75,
};

export function getPriorityTier(fillPct: number): PriorityTier {
  if (fillPct >= 80) return "High";
  if (fillPct >= 50) return "Medium";
  return "Low";
}

export function getPriorityMeta(tier: PriorityTier): {
  label: string;
  action: string;
} {
  if (tier === "High") {
    return {
      label: "High Priority — Dispatch Required",
      action: "Dispatch immediately",
    };
  }
  if (tier === "Medium") {
    return {
      label: "Medium Priority — Monitor",
      action: "Monitor for next shift",
    };
  }
  return {
    label: "Low Priority — Defer",
    action: "Defer / Skip collection",
  };
}

function formatHoursUntilFull(
  predictedFillPct: number,
  effectiveHourlyRatePct: number
): string {
  if (predictedFillPct >= 95) return "Overflow risk (< 0.5 hrs)";
  if (predictedFillPct >= 80) return "1.0 – 2.0 hrs to overflow";
  const remaining = Math.max(0, 100 - predictedFillPct);
  const hours = remaining / Math.max(0.8, effectiveHourlyRatePct);
  if (hours > 24) return "24+ hrs remaining";
  return `${hours.toFixed(1)} hrs remaining`;
}

export function predictBinState(
  bin: CampusBin,
  settings: SimulationSettings
): PredictedBin {
  if (bin.isClearedThisShift || bin.currentFillPct === 0) {
    const meta = getPriorityMeta("Low");
    return {
      ...bin,
      currentFillPct: 0,
      predictedFillPct: 0,
      predictedWeightKg: 0,
      priorityTier: "Low",
      priorityLabel: meta.label,
      recommendedAction: "Cleared this shift",
      hoursUntilFull: "24+ hrs remaining",
      confidencePct: 98,
      featureContributions: [
        {
          feature: "Shift Clearance Event",
          impactPct: 0,
          detail: "Bin emptied and verified at 0% capacity",
        },
      ],
    };
  }

  const isWeekend =
    settings.weekendSurge || WEEKEND_DAYS.includes(settings.dayOfWeek);
  const shiftFactor = SHIFT_ZONE_FACTORS[settings.shift][bin.zoneCategory];
  const dayModifier = isWeekend ? ZONE_WEEKEND_MODIFIER[bin.zoneCategory] : 1.0;
  const festModifier = settings.campusFestMode
    ? ZONE_FEST_MODIFIER[bin.zoneCategory]
    : 1.0;

  // Transparent Random Forest-style feature synthesis:
  // 1. Lag velocity (recent 3h slope)
  const lagVelocityPct = Math.max(
    1,
    (bin.currentFillPct - bin.lagStats.lag3hFillPct) / 3
  );
  // 2. Historical 24h lag anchor pull
  const lagAnchorDelta =
    (bin.lagStats.lag24hAvgFillPct - bin.currentFillPct) * 0.16;

  // 3. Expected 2.5-hour lookahead shift accumulation
  const lookaheadHours = 2.4;
  const effectiveHourlyRate =
    (bin.baseHourlyRatePct * 0.65 + lagVelocityPct * 0.35) *
    shiftFactor *
    dayModifier *
    festModifier *
    settings.footfallFactor;

  const shiftDelta = effectiveHourlyRate * lookaheadHours;

  // Combine current level + lag anchor + projected shift accumulation
  const rawPredicted =
    bin.currentFillPct * (isWeekend && dayModifier < 0.5 ? 0.85 : 1.0) +
    shiftDelta +
    Math.max(-4, lagAnchorDelta);

  const predictedFillPct = Math.min(100, Math.max(5, Math.round(rawPredicted)));
  const predictedWeightKg = Number(
    ((predictedFillPct / 100) * bin.capacityKg).toFixed(1)
  );
  const priorityTier = getPriorityTier(predictedFillPct);
  const meta = getPriorityMeta(priorityTier);

  const featureContributions: FeatureContribution[] = [
    {
      feature: "Current + Lag-3h Velocity",
      impactPct: Math.round(bin.currentFillPct),
      detail: `${bin.currentFillPct}% baseline (${lagVelocityPct.toFixed(1)}%/hr recent slope)`,
    },
    {
      feature: `${settings.shift} Shift & Zone Curve`,
      impactPct: Math.round(shiftDelta),
      detail: `${shiftFactor.toFixed(2)}x zone multiplier over ${lookaheadHours}h window`,
    },
    {
      feature: "Footfall & Event Modifiers",
      impactPct: Math.round(
        (settings.footfallFactor * dayModifier * festModifier - 1) * 20
      ),
      detail: `Footfall ${Math.round(settings.footfallFactor * 100)}%${
        isWeekend ? " • Weekend Surge" : ""
      }${settings.campusFestMode ? " • Campus Fest" : ""}`,
    },
    {
      feature: "24h Historical Lag Mean",
      impactPct: Math.round(lagAnchorDelta),
      detail: `Prior 24h average at ${bin.lagStats.lag24hAvgFillPct}% (${bin.lagStats.rolling7dAvgKg} kg 7d avg)`,
    },
  ];

  // Deterministic confidence estimate (higher on steady weekdays, slightly wider variance during fest)
  const confidencePct = settings.campusFestMode ? 89 : isWeekend ? 92 : 95;

  return {
    ...bin,
    predictedFillPct,
    predictedWeightKg,
    priorityTier,
    priorityLabel: meta.label,
    recommendedAction: meta.action,
    hoursUntilFull: formatHoursUntilFull(predictedFillPct, effectiveHourlyRate),
    confidencePct,
    featureContributions,
  };
}

export function predictAllBins(
  bins: CampusBin[],
  settings: SimulationSettings
): PredictedBin[] {
  return bins.map((bin) => predictBinState(bin, settings));
}

// 24-hour accumulation profile curves by zone (00:00 to 23:00)
const BASE_HOURLY_CURVE: Record<ZoneCategory, number[]> = {
  "Campus Canteen": [
    12, 12, 13, 14, 16, 20, 28, 42, 56, 63, 70, 79, 91, 96, 88, 76, 72, 68, 74,
    81, 64, 42, 24, 15,
  ],
  "Main Academic Block": [
    18, 18, 18, 18, 19, 20, 22, 28, 38, 49, 57, 64, 68, 71, 69, 65, 58, 48, 36,
    28, 22, 20, 19, 18,
  ],
  "Student Hostels - Block A & B": [
    44, 45, 46, 46, 48, 52, 61, 74, 83, 76, 62, 54, 51, 53, 56, 60, 67, 75, 84,
    90, 92, 82, 64, 50,
  ],
  "Central Library": [
    14, 14, 14, 14, 14, 15, 16, 18, 22, 26, 31, 35, 38, 40, 42, 41, 39, 36, 30,
    24, 19, 16, 15, 14,
  ],
  "Administrative Block": [
    16, 16, 16, 16, 16, 17, 18, 21, 27, 34, 40, 45, 49, 51, 50, 47, 42, 33, 24,
    20, 18, 17, 16, 16,
  ],
  "Sports Complex & Ground": [
    15, 15, 15, 15, 16, 19, 25, 31, 34, 30, 28, 27, 29, 31, 34, 39, 48, 59, 67,
    63, 49, 34, 22, 16,
  ],
};

export function generate24HourZoneForecast(
  settings: SimulationSettings
): HourlyZoneForecast[] {
  const isWeekend =
    settings.weekendSurge || WEEKEND_DAYS.includes(settings.dayOfWeek);

  const scale = (zone: ZoneCategory, baseVal: number): number => {
    const dayMod = isWeekend ? ZONE_WEEKEND_MODIFIER[zone] : 1.0;
    const festMod = settings.campusFestMode ? ZONE_FEST_MODIFIER[zone] : 1.0;
    const adjusted =
      baseVal * (0.45 + 0.55 * settings.footfallFactor) *
      (0.55 + 0.45 * dayMod) *
      (0.6 + 0.4 * festMod);
    return Math.min(100, Math.max(5, Math.round(adjusted)));
  };

  return Array.from({ length: 24 }, (_, hour) => {
    const hourLabel = `${hour.toString().padStart(2, "0")}:00`;
    return {
      hour,
      hourLabel,
      "Campus Canteen": scale(
        "Campus Canteen",
        BASE_HOURLY_CURVE["Campus Canteen"][hour]
      ),
      "Main Academic Block": scale(
        "Main Academic Block",
        BASE_HOURLY_CURVE["Main Academic Block"][hour]
      ),
      "Student Hostels - Block A & B": scale(
        "Student Hostels - Block A & B",
        BASE_HOURLY_CURVE["Student Hostels - Block A & B"][hour]
      ),
      "Central Library": scale(
        "Central Library",
        BASE_HOURLY_CURVE["Central Library"][hour]
      ),
      "Administrative Block": scale(
        "Administrative Block",
        BASE_HOURLY_CURVE["Administrative Block"][hour]
      ),
      "Sports Complex & Ground": scale(
        "Sports Complex & Ground",
        BASE_HOURLY_CURVE["Sports Complex & Ground"][hour]
      ),
    };
  });
}
