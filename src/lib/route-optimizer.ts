import {
  CampusDepot,
  GeoPoint,
  OptimizedRouteResult,
  PredictedBin,
  RouteStop,
} from "@/types/smartbin";

const EARTH_RADIUS_KM = 6371;
// Campus walkways and service roads add ~1.35x over straight-line Haversine distance
const CAMPUS_PATH_FACTOR = 1.35;
// Campus sanitation utility truck fuel & emissions constants
const FUEL_LITERS_PER_KM = 0.24;
const IDLE_FUEL_LITERS_PER_STOP = 0.05;
const CO2_KG_PER_LITER_DIESEL = 2.68;
const VEHICLE_AVG_SPEED_KMH = 14;
const SERVICE_MINS_PER_BIN = 3.5;

export function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return EARTH_RADIUS_KM * c * CAMPUS_PATH_FACTOR;
}

export function calculateBearingDeg(from: GeoPoint, to: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLng = toRad(to.lng - from.lng);

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function computeSequentialRouteDistance(
  bins: PredictedBin[],
  depot: CampusDepot
): number {
  if (bins.length === 0) return 0;
  let total = 0;
  let prev = depot.location;
  for (const bin of bins) {
    total += haversineDistanceKm(prev, bin.location);
    prev = bin.location;
  }
  total += haversineDistanceKm(prev, depot.location);
  return total;
}

export function optimizeCollectionRoute(
  allBins: PredictedBin[],
  depot: CampusDepot,
  options: {
    includeMedium: boolean;
    selectedBinIds: string[];
  }
): OptimizedRouteResult {
  // Filter bins requiring service: High Priority bins, plus Medium bins if toggled
  // or any bin explicitly checked by the supervisor in the dispatch table.
  const selectedSet = new Set(options.selectedBinIds);
  const targetBins = allBins.filter((bin) => {
    if (bin.isClearedThisShift || bin.predictedFillPct === 0) return false;
    if (bin.priorityTier === "High") return true;
    if (options.includeMedium && bin.priorityTier === "Medium") return true;
    if (selectedSet.has(bin.id)) return true;
    return false;
  });

  // Unoptimized baseline: static fixed schedule visits ALL campus bins sequentially
  const baselineDistanceKm = Number(
    Math.max(0.85, computeSequentialRouteDistance(allBins, depot)).toFixed(2)
  );
  const baselineFuelLiters =
    baselineDistanceKm * FUEL_LITERS_PER_KM +
    allBins.length * IDLE_FUEL_LITERS_PER_STOP;
  const baselineCo2Kg = baselineFuelLiters * CO2_KG_PER_LITER_DIESEL;

  if (targetBins.length === 0) {
    return {
      stops: [
        {
          stepNumber: 1,
          id: depot.id,
          label: depot.name,
          zoneCategory: "Waste Handling Depot",
          isDepot: true,
          location: depot.location,
          legDistanceKm: 0,
          cumulativeDistanceKm: 0,
          bearingDeg: 0,
        },
      ],
      servicedBinsCount: 0,
      skippedBinsCount: allBins.length,
      totalBinsCount: allBins.length,
      optimizedDistanceKm: 0,
      baselineDistanceKm,
      distanceSavedKm: baselineDistanceKm,
      distanceSavedPct: 100,
      fuelSavedLiters: Number(baselineFuelLiters.toFixed(2)),
      fuelSavedPct: 100,
      co2SavedKg: Number(baselineCo2Kg.toFixed(2)),
      co2SavedPct: 100,
      estimatedDurationMins: 0,
    };
  }

  // Nearest-Neighbor / Greedy TSP starting from Central Waste Handling Depot
  const remaining = [...targetBins];
  const orderedBins: PredictedBin[] = [];
  let currentPoint: GeoPoint = depot.location;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const d = haversineDistanceKm(currentPoint, remaining[i].location);
      // Slight tie-breaker preference for higher fill % when distances are nearly equal
      const adjustedScore = d - remaining[i].predictedFillPct * 0.0002;
      if (adjustedScore < bestDist) {
        bestDist = adjustedScore;
        bestIdx = i;
      }
    }

    const nextBin = remaining.splice(bestIdx, 1)[0];
    orderedBins.push(nextBin);
    currentPoint = nextBin.location;
  }

  const stops: RouteStop[] = [];
  let cumulativeDistanceKm = 0;

  stops.push({
    stepNumber: 1,
    id: depot.id,
    label: depot.name,
    zoneCategory: "Waste Handling Depot",
    isDepot: true,
    location: depot.location,
    legDistanceKm: 0,
    cumulativeDistanceKm: 0,
    bearingDeg: calculateBearingDeg(depot.location, orderedBins[0].location),
  });

  let prevPoint = depot.location;
  orderedBins.forEach((bin, index) => {
    const legDist = haversineDistanceKm(prevPoint, bin.location);
    cumulativeDistanceKm += legDist;
    stops.push({
      stepNumber: index + 2,
      id: bin.id,
      label: bin.zoneName,
      zoneCategory: bin.zoneCategory,
      isDepot: false,
      location: bin.location,
      legDistanceKm: Number(legDist.toFixed(2)),
      cumulativeDistanceKm: Number(cumulativeDistanceKm.toFixed(2)),
      bearingDeg: calculateBearingDeg(prevPoint, bin.location),
      predictedFillPct: bin.predictedFillPct,
      predictedWeightKg: bin.predictedWeightKg,
      priorityTier: bin.priorityTier,
    });
    prevPoint = bin.location;
  });

  // Return leg back to Depot
  const returnLegDist = haversineDistanceKm(prevPoint, depot.location);
  cumulativeDistanceKm += returnLegDist;
  stops.push({
    stepNumber: orderedBins.length + 2,
    id: `${depot.id}-RETURN`,
    label: `${depot.name} (Return)`,
    zoneCategory: "Waste Handling Depot",
    isDepot: true,
    location: depot.location,
    legDistanceKm: Number(returnLegDist.toFixed(2)),
    cumulativeDistanceKm: Number(cumulativeDistanceKm.toFixed(2)),
    bearingDeg: calculateBearingDeg(prevPoint, depot.location),
  });

  const optimizedDistanceKm = Number(cumulativeDistanceKm.toFixed(2));
  const optimizedFuelLiters =
    optimizedDistanceKm * FUEL_LITERS_PER_KM +
    orderedBins.length * IDLE_FUEL_LITERS_PER_STOP;
  const optimizedCo2Kg = optimizedFuelLiters * CO2_KG_PER_LITER_DIESEL;

  const distanceSavedKm = Number(
    Math.max(0, baselineDistanceKm - optimizedDistanceKm).toFixed(2)
  );
  const distanceSavedPct =
    baselineDistanceKm > 0
      ? Math.max(
          0,
          Math.round((distanceSavedKm / baselineDistanceKm) * 100)
        )
      : 0;

  const fuelSavedLiters = Number(
    Math.max(0, baselineFuelLiters - optimizedFuelLiters).toFixed(2)
  );
  const fuelSavedPct =
    baselineFuelLiters > 0
      ? Math.max(
          0,
          Math.round((fuelSavedLiters / baselineFuelLiters) * 100)
        )
      : 0;

  const co2SavedKg = Number(
    Math.max(0, baselineCo2Kg - optimizedCo2Kg).toFixed(2)
  );
  const co2SavedPct =
    baselineCo2Kg > 0
      ? Math.max(0, Math.round((co2SavedKg / baselineCo2Kg) * 100))
      : 0;

  const estimatedDurationMins = Math.round(
    (optimizedDistanceKm / VEHICLE_AVG_SPEED_KMH) * 60 +
      orderedBins.length * SERVICE_MINS_PER_BIN
  );

  return {
    stops,
    servicedBinsCount: orderedBins.length,
    skippedBinsCount: allBins.length - orderedBins.length,
    totalBinsCount: allBins.length,
    optimizedDistanceKm,
    baselineDistanceKm,
    distanceSavedKm,
    distanceSavedPct,
    fuelSavedLiters,
    fuelSavedPct,
    co2SavedKg,
    co2SavedPct,
    estimatedDurationMins,
  };
}
