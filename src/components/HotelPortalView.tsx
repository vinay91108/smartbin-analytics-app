"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  BellPlus,
  Building,
  CheckCircle2,
  ClipboardCheck,
  IndianRupee,
  ShieldCheck,
  Store,
} from "lucide-react";
import {
  ComplianceFineRecord,
  PickupNotice,
} from "@/types/smartbin";
import { BULK_ESTABLISHMENTS, formatInr } from "@/lib/establishments";
import { cn } from "@/lib/utils";

interface HotelPortalViewProps {
  complianceRecords: ComplianceFineRecord[];
  pickupNotices: PickupNotice[];
  onSubmitPickupNotice: (establishmentId: string, estimatedFillPct: number) => void;
  onRunComplianceAudit: () => void;
  onToggleFineStatus: (fineId: string) => void;
}

export function HotelPortalView({
  complianceRecords,
  pickupNotices,
  onSubmitPickupNotice,
  onRunComplianceAudit,
  onToggleFineStatus,
}: HotelPortalViewProps) {
  const [selectedEstablishmentId, setSelectedEstablishmentId] = useState<string>(
    BULK_ESTABLISHMENTS[0]?.id ?? ""
  );
  const [estimatedFillPct, setEstimatedFillPct] = useState<number>(88);

  const selectedEstablishment =
    BULK_ESTABLISHMENTS.find((e) => e.id === selectedEstablishmentId) ??
    BULK_ESTABLISHMENTS[0];

  const metrics = useMemo(() => {
    const totalPenaltiesInr = complianceRecords.reduce(
      (sum, rec) => sum + rec.fineAmountInr,
      0
    );
    const unpaidInr = complianceRecords
      .filter((r) => r.status === "Unpaid")
      .reduce((sum, r) => sum + r.fineAmountInr, 0);

    // Calculate compliance rate based on establishments without active unpaid violations
    const unpaidEstablishments = new Set(
      complianceRecords
        .filter((r) => r.status === "Unpaid")
        .map((r) => r.establishmentName)
    );
    const compliantCount = Math.max(
      0,
      BULK_ESTABLISHMENTS.length - unpaidEstablishments.size
    );
    const complianceRatePct = Math.round(
      (compliantCount / BULK_ESTABLISHMENTS.length) * 100
    );

    return {
      totalPenaltiesInr,
      unpaidInr,
      complianceRatePct,
      compliantCount,
    };
  }, [complianceRecords]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEstablishment) return;
    onSubmitPickupNotice(selectedEstablishment.id, estimatedFillPct);
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4 shadow-sm dark:border-rose-900/50 dark:bg-rose-950/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-800 dark:text-rose-300">
              Total Penalties Levied (₹)
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400">
              <IndianRupee className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-3xl font-extrabold text-rose-700 dark:text-rose-300">
            {formatInr(metrics.totalPenaltiesInr)}
          </p>
          <p className="mt-1 text-xs text-rose-700/80 dark:text-rose-400/80">
            {formatInr(metrics.unpaidInr)} currently unpaid across{" "}
            {complianceRecords.filter((r) => r.status === "Unpaid").length}{" "}
            notices
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-sm dark:border-emerald-900/50 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              Compliance Rate (%)
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700 dark:text-emerald-300">
            {metrics.complianceRatePct}%
          </p>
          <p className="mt-1 text-xs text-emerald-700/80 dark:text-emerald-400/80">
            {metrics.compliantCount} of {BULK_ESTABLISHMENTS.length} bulk
            generators clear of unpaid fines
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Submitted Pickup Notices
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400">
              <BellPlus className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
            {pickupNotices.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Self-reported alerts sync directly to Supervisor Map
          </p>
        </div>
      </section>

      {/* Mandatory Pickup Request Form + Recent Self-Reports */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
          <div className="mb-4 border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <Store className="h-5 w-5 text-emerald-600" />
              <span>Mandatory Pickup Request Form</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              BBMP SWM By-Laws require commercial bulk generators (&ge;100 kg/day) to notify BBMP before bins exceed 85% capacity to avoid ₹5,000 overflow fines.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="establishment-select"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Select Commercial Establishment / Cluster
              </label>
              <select
                id="establishment-select"
                value={selectedEstablishmentId}
                onChange={(e) => setSelectedEstablishmentId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {BULK_ESTABLISHMENTS.map((est) => (
                  <option key={est.id} value={est.id}>
                    {est.name} — {est.wardOrZoneLabel}
                  </option>
                ))}
              </select>
              {selectedEstablishment && (
                <p className="text-[11px] text-slate-500">
                  Linked Telemetry Node:{" "}
                  <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                    {selectedEstablishment.linkedNodeId}
                  </span>{" "}
                  ({selectedEstablishment.categoryLabel})
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <label htmlFor="estimated-fill-input">
                  Estimated Current Fill Percentage (%)
                </label>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 font-mono text-xs font-extrabold",
                    estimatedFillPct >= 80
                      ? "bg-red-500/15 text-red-700 dark:text-red-300"
                      : estimatedFillPct >= 50
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  )}
                >
                  {estimatedFillPct}%
                </span>
              </div>

              <div className="flex items-center gap-3">
                <input
                  id="estimated-fill-input"
                  type="range"
                  min={15}
                  max={100}
                  step={1}
                  value={estimatedFillPct}
                  onChange={(e) => setEstimatedFillPct(Number(e.target.value))}
                  className="h-2 flex-1 cursor-pointer appearance-none rounded-lg bg-slate-200 accent-emerald-600 dark:bg-slate-800"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={estimatedFillPct}
                  onChange={(e) =>
                    setEstimatedFillPct(
                      Math.min(100, Math.max(0, Number(e.target.value) || 0))
                    )
                  }
                  aria-label="Estimated fill percentage number"
                  className="w-20 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-center font-mono text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              <strong>Compliance Notice:</strong> Submitting dispatches an immediate high-priority alert (&ge;85%) to the Supervisor Map. Submitting false pickup alerts when actual fill is &lt;40% incurs a <strong>₹2,500</strong> penalty if flagged by the driver.
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
            >
              <BellPlus className="h-4 w-4" />
              <span>Notify BBMP for Pickup</span>
            </button>
          </form>
        </section>

        {/* Recent Self-Reported Pickup Notices */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Building className="h-4 w-4 text-sky-600" />
              <span>Live Notice Log</span>
            </h3>
            <span className="text-[11px] font-semibold text-slate-500">
              Synced to Supervisor
            </span>
          </div>

          {pickupNotices.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-slate-800">
              No pickup notices submitted in this session yet. Use the form to notify BBMP.
            </div>
          ) : (
            <div className="max-h-[290px] space-y-2.5 overflow-y-auto pr-1">
              {pickupNotices.map((notice) => (
                <div
                  key={notice.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {notice.establishmentName}
                    </span>
                    <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-extrabold text-red-700 dark:text-red-300">
                      {notice.reportedFillPct}% Reported
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {notice.wardOrZone} •{" "}
                    <span className="font-mono">{notice.linkedNodeId}</span>
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-400">
                    Submitted: {notice.timestamp}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Automated BBMP Compliance & Fine Tracker Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <AlertTriangle className="h-5 w-5 text-rose-600" />
              <span>Automated BBMP Compliance &amp; Fine Tracker</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Scans all monitored nodes: establishments at &ge;85% fill without an advance pickup notice are fined ₹5,000; driver-flagged false calls incur ₹2,500.
            </p>
          </div>

          <button
            type="button"
            onClick={onRunComplianceAudit}
            className="inline-flex w-fit items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700 active:scale-[0.99]"
          >
            <ClipboardCheck className="h-4 w-4" />
            <span>Run Compliance Audit</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <th className="px-3 py-3">Establishment Name</th>
                <th className="px-3 py-3">Ward / Zone</th>
                <th className="px-3 py-3">Violation Type</th>
                <th className="px-3 py-3">Fine Amount</th>
                <th className="px-3 py-3">Timestamp</th>
                <th className="px-3 py-3 text-right">Status (Toggle)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {complianceRecords.map((rec) => (
                <tr
                  key={rec.id}
                  className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="px-3 py-3">
                    <p className="font-bold text-slate-900 dark:text-white">
                      {rec.establishmentName}
                    </p>
                    <p className="text-[11px] text-slate-500">{rec.reason}</p>
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-medium text-slate-800 dark:text-slate-200">
                      {rec.wardOrZone}
                    </p>
                    <p className="font-mono text-[10px] text-slate-500">
                      {rec.linkedNodeId}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={cn(
                        "inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold",
                        rec.violationType === "Unreported Overflow"
                          ? "border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300"
                          : "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      )}
                    >
                      {rec.violationType}
                    </span>
                  </td>
                  <td className="px-3 py-3 font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                    {formatInr(rec.fineAmountInr)}
                  </td>
                  <td className="px-3 py-3 font-mono text-slate-600 dark:text-slate-400">
                    {rec.timestamp}
                  </td>
                  <td className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onToggleFineStatus(rec.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-bold transition",
                        rec.status === "Paid"
                          ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
                          : "border-rose-500/30 bg-rose-500/15 text-rose-700 hover:bg-rose-500/25 dark:text-rose-300"
                      )}
                    >
                      {rec.status === "Paid" && (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      <span>{rec.status}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
