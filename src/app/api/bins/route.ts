import { NextResponse } from "next/server";
import {
  DEFAULT_SIMULATION_SETTINGS,
  INITIAL_CAMPUS_BINS,
} from "@/lib/campus-data";
import { predictAllBins } from "@/lib/predictor";

export async function GET() {
  const predictedBins = predictAllBins(
    INITIAL_CAMPUS_BINS,
    DEFAULT_SIMULATION_SETTINGS
  );

  return NextResponse.json({
    status: "live-predictive-forecasting",
    campus: "BMSIT Yelahanka, Bengaluru",
    center: { lat: 13.1332, lng: 77.5683 },
    timestamp: new Date().toISOString(),
    bins: predictedBins,
  });
}
