import { BulkEstablishment, ComplianceFineRecord } from "@/types/smartbin";

export const DRIVER_VEHICLE_ID = "KA-01-MG-4412";

export const BULK_ESTABLISHMENTS: BulkEstablishment[] = [
  {
    id: "EST-IND-01",
    name: "Indiranagar F&B Cluster",
    linkedNodeId: "WARD-88",
    linkedScope: "bbmp",
    wardOrZoneLabel: "Ward 88 (Indiranagar 100ft Rd)",
    categoryLabel: "Hospitality & Restaurants",
  },
  {
    id: "EST-KOR-02",
    name: "Koramangala 5th Block Restaurants",
    linkedNodeId: "WARD-151",
    linkedScope: "bbmp",
    wardOrZoneLabel: "Ward 151 (Koramangala 5th Block)",
    categoryLabel: "Cafes & Fine Dining",
  },
  {
    id: "EST-MAL-03",
    name: "Malleshwaram Food Street",
    linkedNodeId: "WARD-45",
    linkedScope: "bbmp",
    wardOrZoneLabel: "Ward 45 (Malleshwaram Market)",
    categoryLabel: "Market & Food Vendors",
  },
  {
    id: "EST-SHV-04",
    name: "Shivajinagar Commercial Kitchens",
    linkedNodeId: "WARD-80",
    linkedScope: "bbmp",
    wardOrZoneLabel: "Ward 80 (Shivajinagar)",
    categoryLabel: "Commercial Catering",
  },
  {
    id: "EST-BMS-05",
    name: "BMSIT Main Canteen",
    linkedNodeId: "BIN-CNT-01",
    linkedScope: "campus",
    wardOrZoneLabel: "Campus Canteen — Main Dining",
    categoryLabel: "Institutional Dining Hall",
  },
];

export const INITIAL_COMPLIANCE_RECORDS: ComplianceFineRecord[] = [
  {
    id: "FINE-2041",
    establishmentName: "Shivajinagar Commercial Kitchens",
    linkedNodeId: "WARD-80",
    wardOrZone: "Ward 80 (Shivajinagar)",
    violationType: "Unreported Overflow",
    reason: "Failure to Notify Overflow (91% fill detected without advance notice)",
    fineAmountInr: 5000,
    timestamp: "2026-12-09 18:15",
    status: "Unpaid",
  },
  {
    id: "FINE-2038",
    establishmentName: "Indiranagar F&B Cluster",
    linkedNodeId: "WARD-88",
    wardOrZone: "Ward 88 (Indiranagar 100ft Rd)",
    violationType: "False Pickup Alert",
    reason: "Compactor dispatched on emergency call; actual bin fill verified at 32% (<40%)",
    fineAmountInr: 2500,
    timestamp: "2026-12-08 21:40",
    status: "Paid",
  },
  {
    id: "FINE-2034",
    establishmentName: "Malleshwaram Food Street",
    linkedNodeId: "WARD-45",
    wardOrZone: "Ward 45 (Malleshwaram Market)",
    violationType: "Unreported Overflow",
    reason: "Failure to Notify Overflow (88% organic surge during morning market)",
    fineAmountInr: 5000,
    timestamp: "2026-12-08 09:20",
    status: "Unpaid",
  },
];

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}
