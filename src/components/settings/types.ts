/**
 * Settings sayfasının paylaştığı tipler. /api/settings GET çıktısının şeması.
 */

export interface SettingsUser {
  id: string;
  name: string;
  email: string;
  companyName: string;
  role: string;
  companyId: string | null;
}

export interface SettingsCompany {
  id: string;
  name: string;
  sector: string;
  taxId: string | null;
  city: string | null;
  country: string;
  plan: string;
  createdAt: string;
}

export interface SettingsEmissionFactor {
  id: string;
  category: string;
  fuelType: string;
  unit: string;
  factor: number;
  source: string | null;
  region: string;
  year: number;
  isActive: boolean;
}

export interface SettingsResponse {
  user: SettingsUser | null;
  company: SettingsCompany | null;
  factors: SettingsEmissionFactor[];
}
