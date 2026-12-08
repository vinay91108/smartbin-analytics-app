import { NextRequest, NextResponse } from "next/server";
import {
  DEFAULT_SIMULATION_SETTINGS,
  HISTORICAL_COLLECTION_RECORDS,
} from "@/lib/campus-data";
import { BBMP_HISTORICAL_RECORDS } from "@/lib/bbmp-data";
import { generate24HourZoneForecast } from "@/lib/predictor";

export async function GET(request: NextRequest) {
  const scope =
    request.nextUrl.searchParams.get("scope") === "campus" ? "campus" : "bbmp";

  return NextResponse.json({
    scope,
    hourlyZoneForecast: generate24HourZoneForecast(
      scope,
      DEFAULT_SIMULATION_SETTINGS
    ),
    historicalRecords:
      scope === "bbmp"
        ? BBMP_HISTORICAL_RECORDS
        : HISTORICAL_COLLECTION_RECORDS,
  });
}
