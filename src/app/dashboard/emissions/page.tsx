"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useApi } from "@/lib/client/use-api";
import { canWrite, isAdmin } from "@/lib/permissions";
import { EmissionsToolbar } from "@/components/emissions/EmissionsToolbar";
import { EmissionsFilters } from "@/components/emissions/EmissionsFilters";
import { EmissionsTable } from "@/components/emissions/EmissionsTable";
import type {
  EmissionsFacility,
  EmissionRecordRow,
  EmissionsListFilters,
} from "@/components/emissions/types";

/**
 * Emisyon kayıtları sayfası — thin orchestrator.
 *
 * Sorumluluklar:
 *   • Auth bağlamından role + writable/admin türetmek
 *   • Filtre state'i + filtreye göre SWR key'i
 *   • Tesisler + kayıtlar verisini SWR ile çekmek (caching + revalidation)
 *   • Status filtresini client tarafında uygulamak (server filtre opsiyonel
 *     değil; UI'da anlık geçiş daha hızlı)
 *
 * İş mantığı (mutation, doğrulama, render) feature component'lerinde:
 *   `src/components/emissions/`
 */
export default function EmissionsPage() {
  const { data: session } = useSession();
  const role = session?.user?.role;
  const writable = canWrite(role);
  const admin = isAdmin(role);

  const [filters, setFilters] = useState<EmissionsListFilters>({
    facility: "",
    year: "",
    status: "",
  });

  // SWR key'i filtre değiştikçe yeniden hesaplanır → otomatik refetch.
  const recordsKey = useMemo(() => {
    const params = new URLSearchParams();
    if (filters.facility) params.set("facilityId", filters.facility);
    if (filters.year) params.set("year", filters.year);
    return `/api/emissions${params.size ? `?${params}` : ""}`;
  }, [filters.facility, filters.year]);

  const { data: facilities = [] } = useApi<EmissionsFacility[]>("/api/facilities");
  const { data: records = [], isLoading } = useApi<EmissionRecordRow[]>(recordsKey);

  // Status filtresi yalnızca client tarafında uygulanıyor — server liste
  // sorgusunda bu kriter yok. Listeyi tekrar fetch etmek yerine bellekte filtrele.
  const visibleRecords = filters.status
    ? records.filter((r) => r.status === filters.status)
    : records;

  return (
    <div className="space-y-6">
      <EmissionsToolbar writable={writable} facilities={facilities} />
      <EmissionsFilters
        facilities={facilities}
        filters={filters}
        onChange={setFilters}
      />
      <EmissionsTable
        records={visibleRecords}
        loading={isLoading}
        hasAnyRecord={records.length > 0}
        role={role}
        writable={writable}
        admin={admin}
      />
    </div>
  );
}
