"use client";

import React, { useEffect, useMemo } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import {
  AppScope,
  CampusDepot,
  OptimizedRouteResult,
  PredictedBin,
  PriorityTier,
} from "@/types/smartbin";

interface CampusLeafletMapProps {
  scope: AppScope;
  center: [number, number];
  defaultZoom: number;
  depot: CampusDepot;
  bins: PredictedBin[];
  optimizedRoute: OptimizedRouteResult | null;
  onMarkCollected: (binId: string) => void;
  focusTrigger: number;
}

function getTierColors(tier: PriorityTier) {
  if (tier === "High") {
    return {
      bg: "#ef4444",
      border: "#b91c1c",
      glow: "rgba(239, 68, 68, 0.35)",
      text: "#ffffff",
      badgeBg: "bg-red-100 text-red-800 border-red-300",
    };
  }
  if (tier === "Medium") {
    return {
      bg: "#f59e0b",
      border: "#b45309",
      glow: "rgba(245, 158, 11, 0.32)",
      text: "#111827",
      badgeBg: "bg-amber-100 text-amber-800 border-amber-300",
    };
  }
  return {
    bg: "#10b981",
    border: "#047857",
    glow: "rgba(16, 185, 129, 0.28)",
    text: "#ffffff",
    badgeBg: "bg-emerald-100 text-emerald-800 border-emerald-300",
  };
}

function createDepotIcon(label: string) {
  return L.divIcon({
    className: "smartbin-depot-icon",
    html: `
      <div style="
        display:flex;
        align-items:center;
        gap:4px;
        background:#1e293b;
        color:#ffffff;
        border:2px solid #38bdf8;
        border-radius:10px;
        padding:4px 8px;
        font-size:11px;
        font-weight:700;
        box-shadow:0 4px 12px rgba(15,23,42,0.35);
        white-space:nowrap;
        transform:translate(-50%, -50%);
      ">
        <span style="display:inline-block;width:8px;height:8px;border-radius:9999px;background:#38bdf8;"></span>
        <span>${label}</span>
      </div>
    `,
    iconSize: [86, 28],
    iconAnchor: [0, 0],
    popupAnchor: [0, -16],
  });
}

function createBinIcon(
  bin: PredictedBin,
  routeOrderNumber: number | null
) {
  const colors = getTierColors(bin.priorityTier);
  const pulseRing =
    bin.priorityTier === "High"
      ? `box-shadow:0 0 0 5px ${colors.glow}, 0 4px 10px rgba(0,0,0,0.3);`
      : `box-shadow:0 3px 8px rgba(0,0,0,0.28);`;

  const stepBadge =
    routeOrderNumber !== null
      ? `<span style="
          position:absolute;
          top:-8px;
          right:-8px;
          width:18px;
          height:18px;
          border-radius:9999px;
          background:#0f172a;
          color:#ffffff;
          border:2px solid #ffffff;
          font-size:10px;
          font-weight:800;
          display:flex;
          align-items:center;
          justify-content:center;
        ">${routeOrderNumber}</span>`
      : "";

  return L.divIcon({
    className: "smartbin-pin-icon",
    html: `
      <div style="
        position:relative;
        display:flex;
        align-items:center;
        justify-content:center;
        min-width:44px;
        height:28px;
        padding:0 7px;
        border-radius:9999px;
        background:${colors.bg};
        border:2px solid ${colors.border};
        color:${colors.text};
        font-family:system-ui, sans-serif;
        font-size:11px;
        font-weight:800;
        transform:translate(-50%, -50%);
        ${pulseRing}
      ">
        ${bin.predictedFillPct}%
        ${stepBadge}
      </div>
    `,
    iconSize: [46, 28],
    iconAnchor: [0, 0],
    popupAnchor: [0, -16],
  });
}

function createDirectionArrowIcon(bearingDeg: number) {
  return L.divIcon({
    className: "smartbin-arrow-icon",
    html: `
      <div style="
        width:22px;
        height:22px;
        border-radius:9999px;
        background:#0f172a;
        border:2px solid #38bdf8;
        display:flex;
        align-items:center;
        justify-content:center;
        transform:translate(-50%, -50%) rotate(${bearingDeg}deg);
        box-shadow:0 2px 6px rgba(15,23,42,0.35);
      ">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 19V5" />
          <path d="M5 12l7-7 7 7" />
        </svg>
      </div>
    `,
    iconSize: [22, 22],
    iconAnchor: [0, 0],
  });
}

function MapViewportController({
  scope,
  center,
  defaultZoom,
  depot,
  bins,
  optimizedRoute,
  focusTrigger,
}: {
  scope: AppScope;
  center: [number, number];
  defaultZoom: number;
  depot: CampusDepot;
  bins: PredictedBin[];
  optimizedRoute: OptimizedRouteResult | null;
  focusTrigger: number;
}) {
  const map = useMap();

  useEffect(() => {
    const points: [number, number][] = [
      [depot.location.lat, depot.location.lng],
    ];
    if (optimizedRoute && optimizedRoute.stops.length > 1) {
      optimizedRoute.stops.forEach((s) => {
        points.push([s.location.lat, s.location.lng]);
      });
    } else {
      bins.forEach((b) => {
        points.push([b.location.lat, b.location.lng]);
      });
    }

    if (points.length > 1) {
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, {
        padding: [36, 36],
        maxZoom: scope === "bbmp" ? 13 : 17,
      });
    } else {
      map.setView(center, defaultZoom);
    }
  }, [map, scope, center, defaultZoom, depot, bins, optimizedRoute, focusTrigger]);

  return null;
}

export default function CampusLeafletMap({
  scope,
  center,
  defaultZoom,
  depot,
  bins,
  optimizedRoute,
  onMarkCollected,
  focusTrigger,
}: CampusLeafletMapProps) {
  const depotIcon = useMemo(
    () => createDepotIcon(scope === "bbmp" ? "BBMP HUB" : "DEPOT"),
    [scope]
  );

  const routeOrderMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!optimizedRoute) return map;
    let order = 1;
    optimizedRoute.stops.forEach((stop) => {
      if (!stop.isDepot) {
        map.set(stop.id, order++);
      }
    });
    return map;
  }, [optimizedRoute]);

  const routeCoordinates = useMemo<[number, number][]>(() => {
    if (!optimizedRoute || optimizedRoute.stops.length < 2) return [];
    return optimizedRoute.stops.map((stop) => [
      stop.location.lat,
      stop.location.lng,
    ]);
  }, [optimizedRoute]);

  const segmentMidpoints = useMemo(() => {
    if (!optimizedRoute || optimizedRoute.stops.length < 2) return [];
    const arrows: {
      key: string;
      lat: number;
      lng: number;
      bearingDeg: number;
    }[] = [];

    for (let i = 0; i < optimizedRoute.stops.length - 1; i++) {
      const a = optimizedRoute.stops[i];
      const b = optimizedRoute.stops[i + 1];
      arrows.push({
        key: `arrow-${i}-${a.id}-${b.id}`,
        lat: (a.location.lat + b.location.lat) / 2,
        lng: (a.location.lng + b.location.lng) / 2,
        bearingDeg: b.bearingDeg,
      });
    }
    return arrows;
  }, [optimizedRoute]);

  return (
    <div className="relative h-[470px] w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
      <MapContainer
        center={center}
        zoom={defaultZoom}
        scrollWheelZoom={true}
        className="z-0 h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapViewportController
          scope={scope}
          center={center}
          defaultZoom={defaultZoom}
          depot={depot}
          bins={bins}
          optimizedRoute={optimizedRoute}
          focusTrigger={focusTrigger}
        />

        {routeCoordinates.length > 1 && (
          <>
            <Polyline
              positions={routeCoordinates}
              pathOptions={{
                color: "#0284c7",
                weight: 6,
                opacity: 0.3,
              }}
            />
            <Polyline
              positions={routeCoordinates}
              pathOptions={{
                color: "#0ea5e9",
                weight: 3.5,
                opacity: 0.95,
                dashArray: "8 6",
              }}
            />
          </>
        )}

        {segmentMidpoints.map((arrow) => (
          <Marker
            key={arrow.key}
            position={[arrow.lat, arrow.lng]}
            icon={createDirectionArrowIcon(arrow.bearingDeg)}
            interactive={false}
          />
        ))}

        {/* Base Depot Marker */}
        <Marker
          position={[depot.location.lat, depot.location.lng]}
          icon={depotIcon}
        >
          <Popup>
            <div className="min-w-[210px] space-y-1.5 text-slate-800">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold uppercase text-sky-300">
                  Base Dispatch Hub
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  {depot.id}
                </span>
              </div>
              <p className="text-sm font-bold leading-snug">{depot.name}</p>
              <p className="text-xs text-slate-600">{depot.subtitle}</p>
              <p className="font-mono text-[11px] text-slate-500">
                {depot.location.lat.toFixed(4)}° N,{" "}
                {depot.location.lng.toFixed(4)}° E
              </p>
            </div>
          </Popup>
        </Marker>

        {/* Bins / Ward Transfer Stations */}
        {bins.map((bin) => {
          const orderNumber = routeOrderMap.get(bin.id) ?? null;
          const colors = getTierColors(bin.priorityTier);

          return (
            <Marker
              key={`${bin.id}-${bin.predictedFillPct}-${orderNumber ?? "none"}`}
              position={[bin.location.lat, bin.location.lng]}
              icon={createBinIcon(bin, orderNumber)}
            >
              <Popup>
                <div className="min-w-[245px] space-y-2 text-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-slate-500">
                      {bin.id}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${colors.badgeBg}`}
                    >
                      {bin.priorityTier} Priority
                    </span>
                  </div>

                  <div>
                    <p className="text-sm font-bold leading-tight text-slate-900">
                      {bin.zoneName}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {bin.subZoneLabel
                        ? `${bin.subZoneLabel} • ${bin.zoneCategory}`
                        : bin.zoneCategory}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-2 text-xs">
                    <div>
                      <span className="block text-[10px] font-medium text-slate-500">
                        Predicted Fill
                      </span>
                      <span className="text-sm font-extrabold text-slate-900">
                        {bin.predictedFillPct}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-medium text-slate-500">
                        {bin.scope === "bbmp" ? "Est. Load / Cap." : "Est. Weight"}
                      </span>
                      <span className="text-sm font-extrabold text-slate-900">
                        {bin.predictedLoad} {bin.loadUnit}
                        {bin.scope === "bbmp"
                          ? ` / ${bin.capacityValue} TPD`
                          : ""}
                      </span>
                    </div>
                  </div>

                  {bin.wasteBreakdown && (
                    <div className="rounded-lg border border-slate-200 bg-white p-2 text-[11px]">
                      <p className="mb-1 font-semibold text-slate-700">
                        Waste Breakdown (Wet % vs Dry %)
                      </p>
                      <div className="mb-1 flex h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          style={{
                            width: `${bin.wasteBreakdown.wetOrganicPct}%`,
                            backgroundColor: "#10b981",
                          }}
                        />
                        <div
                          style={{
                            width: `${bin.wasteBreakdown.dryRecyclablePct}%`,
                            backgroundColor: "#0ea5e9",
                          }}
                        />
                      </div>
                      <div className="flex justify-between font-medium text-slate-600">
                        <span>Wet: {bin.wasteBreakdown.wetOrganicPct}%</span>
                        <span>Dry: {bin.wasteBreakdown.dryRecyclablePct}%</span>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1 text-xs text-slate-600">
                    <p>
                      <span className="font-semibold text-slate-800">
                        Stream:
                      </span>{" "}
                      {bin.wasteType}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-800">
                        Last Cleared:
                      </span>{" "}
                      {bin.lastClearedTime}
                    </p>
                    {orderNumber !== null && (
                      <p className="font-semibold text-sky-700">
                        Assigned Route Stop #{orderNumber}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onMarkCollected(bin.id)}
                    disabled={bin.predictedFillPct === 0}
                    className="w-full rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                  >
                    {bin.predictedFillPct === 0
                      ? "Cleared (0%)"
                      : bin.scope === "bbmp"
                      ? "Dispatch Compactor & Clear (0%)"
                      : "Mark as Collected (Reset to 0%)"}
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
