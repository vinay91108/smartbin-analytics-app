import { NextResponse } from "next/server";
import {
  DEFAULT_SIMULATION_SETTINGS,
  HISTORICAL_COLLECTION_RECORDS,
} from "@/lib/campus-data";
import { generate24HourZoneForecast } from "@/lib/predictor";

export async function GET() {
  return NextResponse.json({
    hourlyZoneForecast: generate24HourZoneForecast(DEFAULT_SIMULATION_SETTINGS),
    historicalRecords: HISTORICAL_COLLECTION_RECORDS,
  });
}
