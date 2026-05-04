"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { SettingsEmissionFactor } from "./types";

/**
 * Emisyon Faktörleri tab'ı — referans tablo (read-only).
 * Default IPCC + TR-özgü değerler EmissionFactor tablosundan gelir.
 */
export function EmissionFactorsSection({
  factors,
}: {
  factors: SettingsEmissionFactor[];
}) {
  return (
    <Card className="bg-[#1E293B] border-gray-700">
      <CardHeader>
        <CardTitle className="text-white">
          Emisyon Faktörleri (Referans)
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="border-gray-700 hover:bg-transparent">
              <TableHead className="text-gray-400">Kaynak</TableHead>
              <TableHead className="text-gray-400">Birim</TableHead>
              <TableHead className="text-gray-400">
                Faktör (kgCO2e/birim)
              </TableHead>
              <TableHead className="text-gray-400">Kaynak</TableHead>
              <TableHead className="text-gray-400">Bölge</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {factors.map((f) => (
              <TableRow key={f.id} className="border-gray-700 hover:bg-[#0F172A]">
                <TableCell className="text-white">{f.fuelType}</TableCell>
                <TableCell className="text-gray-300">{f.unit}</TableCell>
                <TableCell className="text-emerald-400 font-medium">
                  {f.factor}
                </TableCell>
                <TableCell className="text-gray-400">{f.source}</TableCell>
                <TableCell className="text-gray-400">{f.region}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
