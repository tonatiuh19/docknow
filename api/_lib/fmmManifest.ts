import * as XLSX from "xlsx";
import type { FmmCrewMember } from "./fmm.js";

export interface ManifestInput {
  vesselName: string;
  vesselRegistration: string;
  arrivalDate: string;
  portCode: string;
  crew: FmmCrewMember[];
}

function formatArrivalFileDate(isoDate: string): string {
  const d = isoDate.replace(/-/g, "");
  return d.length === 8 ? d : isoDate;
}

function sanitizeVesselFileToken(name: string): string {
  return name
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 20);
}

export function buildManifestFilename(input: ManifestInput): string {
  const date = formatArrivalFileDate(input.arrivalDate);
  const vessel = sanitizeVesselFileToken(input.vesselName || "VESSEL");
  return `PTO_ARV_${date}_${vessel}.xls`;
}

export function generateInmManifestBuffer(input: ManifestInput): Buffer {
  const embarkationRows: (string | number)[][] = [
    ["Field", "Value"],
    ["Embarkation Name", (input.vesselName || "").toUpperCase()],
    ["Registration", input.vesselRegistration || ""],
    ["Embarkation Type", "Private"],
    ["Arrival Country", "MX"],
    ["Arrival Port", input.portCode],
    ["Arrival Date", input.arrivalDate],
    ["People On Board", input.crew.length],
  ];

  const passengerHeader = [
    "Row",
    "First Name",
    "Last Name",
    "Full Name",
    "Nationality",
    "Passport",
    "Date of Birth",
    "Sex",
    "Country of Residence",
    "Role",
  ];
  const passengerRows = input.crew.map((member, index) => [
    index + 1,
    member.first_name || "",
    member.last_name || "",
    member.full_name,
    member.nationality,
    member.passport_number,
    member.date_of_birth || "",
    member.sex || "",
    member.country_of_residence || "",
    member.role,
  ]);

  const wb = XLSX.utils.book_new();
  const dataSheet = XLSX.utils.aoa_to_sheet([
    ["INM Maritime Passenger Manifest — DATA"],
    [],
    ...embarkationRows,
    [],
    ["PASSENGERS AND CREW"],
    passengerHeader,
    ...passengerRows,
  ]);
  XLSX.utils.book_append_sheet(wb, dataSheet, "DATA");

  const instructions = XLSX.utils.aoa_to_sheet([
    ["DockNow FMM Ready Packet — Instructions"],
    [],
    ["1. Pay INM fee per crew member at Banjercito registroEmbarques"],
    ["2. Email this manifest + payment receipt to your INM port inbox"],
    ["3. Print individual FMM PDF forms from DockNow for each crew member"],
    ["4. Present documents at first port of entry for physical FMM stamp"],
    [],
    ["Filename", buildManifestFilename(input)],
    ["Arrival Port", input.portCode],
  ]);
  XLSX.utils.book_append_sheet(wb, instructions, "Instructions");

  const out = XLSX.write(wb, { type: "buffer", bookType: "xls" });
  return Buffer.from(out);
}
