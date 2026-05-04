"use client";

import { STATUS_LABELS } from "@/lib/labels/status";
import type { EmissionsFacility, EmissionsListFilters } from "./types";

/**
 * Liste üstündeki üç filtre: tesis, yıl, statü. Yerel state tutmaz; üst
 * component'a (EmissionsPage) controlled olarak bağlanır → değişiklik
 * SWR key'ini güncelleyip otomatik fetch tetikler.
 */
export function EmissionsFilters({
  facilities,
  filters,
  onChange,
}: {
  facilities: EmissionsFacility[];
  filters: EmissionsListFilters;
  onChange: (next: EmissionsListFilters) => void;
}) {
  const yearOptions = Array.from(
    { length: 6 },
    (_, i) => new Date().getFullYear() - i
  );

  const update = <K extends keyof EmissionsListFilters>(
    key: K,
    value: EmissionsListFilters[K]
  ) => onChange({ ...filters, [key]: value });

  return (
    <div className="flex flex-wrap gap-4">
      <select
        value={filters.facility}
        onChange={(e) => update("facility", e.target.value)}
        className="h-10 rounded-md border border-gray-600 bg-[#1E293B] text-white px-3"
      >
        <option value="">Tüm Tesisler</option>
        {facilities.map((f) => (
          <option key={f.id} value={f.id}>
            {f.name}
          </option>
        ))}
      </select>

      <select
        value={filters.year}
        onChange={(e) => update("year", e.target.value)}
        className="h-10 rounded-md border border-gray-600 bg-[#1E293B] text-white px-3"
      >
        <option value="">Tüm Yıllar</option>
        {yearOptions.map((y) => (
          <option key={y} value={String(y)}>
            {y}
          </option>
        ))}
      </select>

      <select
        value={filters.status}
        onChange={(e) => update("status", e.target.value)}
        className="h-10 rounded-md border border-gray-600 bg-[#1E293B] text-white px-3"
      >
        <option value="">Tüm Durumlar</option>
        <option value="DRAFT">{STATUS_LABELS.DRAFT}</option>
        <option value="PENDING">{STATUS_LABELS.PENDING}</option>
        <option value="VERIFIED">{STATUS_LABELS.VERIFIED}</option>
        <option value="REJECTED">{STATUS_LABELS.REJECTED}</option>
      </select>
    </div>
  );
}
