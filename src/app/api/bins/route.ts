import { NextRequest, NextResponse } from "next/server";
import {
  DEFAULT_SIMULATION_SETTINGS,
  INITIAL_CAMPUS_BINS,
} from "@/lib/campus-data";
import { INITIAL_BBMP_WARDS } from "@/lib/bbmp-data";
import { predictAllBins } from "@/lib/predictor";

export async function GET(request: NextRequest) {
  const scope =
    request.nextUrl.searchParams.get("scope") === "campus" ? "campus" : "bbmp";
  const source = scope === "bbmp" ? INITIAL_BBMP_WARDS : INITIAL_CAMPUS_BINS;
  const predictedBins = predictAllBins(source, DEFAULT_SIMULATION_SETTINGS);

  return NextResponse.json({
    status: "live-predictive-forecasting",
    scope,
    jurisdiction:
      scope === "bbmp"
        ? "BBMP Bengaluru City (Municipal)"
        : "BMSIT Yelahanka, Bengaluru (Micro)",
    center:
      scope === "bbmp"
        ? { lat: 12.9716, lng: 77.5946 }
        : { lat: 13.1332, lng: 77.5683 },
    timestamp: new Date().toISOString(),
    nodes: predictedBins,
  });
}
