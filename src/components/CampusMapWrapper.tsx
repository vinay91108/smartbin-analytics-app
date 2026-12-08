"use client";

import dynamic from "next/dynamic";
import React from "react";
import { Loader2, MapPin } from "lucide-react";
import {
  AppScope,
  CampusDepot,
  OptimizedRouteResult,
  PredictedBin,
} from "@/types/smartbin";

const CampusLeafletMap = dynamic(() => import("./CampusLeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[470px] w-full flex-col items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
        <span>Loading Interactive OpenStreetMap Grid...</span>
      </div>
      <div className="flex items-center gap-1.5 text-xs text-slate-400">
        <MapPin className="h-3.5 w-3.5" />
        <span>Bengaluru Spatial Telemetry • OpenStreetMap</span>
      </div>
    </div>
  ),
});

interface CampusMapWrapperProps {
  scope: AppScope;
  center: [number, number];
  defaultZoom: number;
  depot: CampusDepot;
  bins: PredictedBin[];
  optimizedRoute: OptimizedRouteResult | null;
  onMarkCollected: (binId: string) => void;
  focusTrigger: number;
}

export function CampusMapWrapper({
  scope,
  center,
  defaultZoom,
  depot,
  bins,
  optimizedRoute,
  onMarkCollected,
  focusTrigger,
}: CampusMapWrapperProps) {
  return (
    <CampusLeafletMap
      scope={scope}
      center={center}
      defaultZoom={defaultZoom}
      depot={depot}
      bins={bins}
      optimizedRoute={optimizedRoute}
      onMarkCollected={onMarkCollected}
      focusTrigger={focusTrigger}
    />
  );
}
