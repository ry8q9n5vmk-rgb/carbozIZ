/**
 * Tek noktadan API client (browser tarafı).
 *
 * Sorumluluklar:
 *   1. `{success, data, error, ...}` envelope'unu çözmek; `success: true` ise
 *      `data`'yı, değilse `ApiError` fırlatmak.
 *   2. JSON Content-Type / Accept header'larını otomatik vermek.
 *   3. Binary endpoint'ler (PDF, XML download) için ayrı bir helper sunmak.
 *
 * Önceden 15+ sayfada `fetch(...).then(r => r.json())` + manuel
 * `if (!data.success) toast.error(...)` örüntüsü kopyalanıyordu. Artık tek yerde.
 *
 * Kullanım:
 *
 *   const facilities = await apiGet<Facility[]>("/api/facilities");
 *   await apiPost("/api/facilities", { name, city });
 *   await apiPatch(`/api/cbam/${id}`, { recalc: true });
 *   await apiDelete(`/api/users/${id}`);
 *
 * Hata yönetimi:
 *
 *   try {
 *     await apiPost(...);
 *   } catch (err) {
 *     if (err instanceof ApiError) toast.error(err.message);
 *   }
 */

// ---------------------------------------------------------------------------
// Tipler
// ---------------------------------------------------------------------------

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  // Bazı endpoint'ler ek alan da koyabilir (code, plan, vb.)
  [extra: string]: unknown;
}

export interface ApiErrorEnvelope {
  success: false;
  error: string;
  // detail, field, code, issues...
  [extra: string]: unknown;
}

export type ApiEnvelope<T> = ApiSuccessEnvelope<T> | ApiErrorEnvelope;

/**
 * API endpoint'inden gelen hata. `status` HTTP kodu, `extra` ise envelope'taki
 * ek alanlar (field, detail, code vb.) — formlarda field-level hata göstermek
 * için kullanışlı.
 */
export class ApiError extends Error {
  status: number;
  extra: Record<string, unknown>;

  constructor(message: string, status: number, extra: Record<string, unknown> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.extra = extra;
  }
}

// ---------------------------------------------------------------------------
// Çekirdek
// ---------------------------------------------------------------------------

interface RequestOptions {
  /** JSON body — apiGet hariç tüm helper'lar kabul eder. */
  body?: unknown;
  /** Header override; Content-Type/Accept otomatik eklenir. */
  headers?: HeadersInit;
  /** Cache stratejisi — RSC ile uyumlu olsa da çoğunlukla browser'da çağrılır. */
  cache?: RequestCache;
  /** AbortSignal — useEffect cleanup ile kullanılır. */
  signal?: AbortSignal;
}

/**
 * Tek bir HTTP çağrısının ortak gövdesi.
 * Envelope'u açar; success ise data, değilse `ApiError` fırlatır.
 */
async function request<T>(
  url: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  opts: RequestOptions = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...((opts.headers as Record<string, string>) ?? {}),
  };

  const res = await fetch(url, {
    method,
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    cache: opts.cache,
    signal: opts.signal,
  });

  // 204 No Content veya boş body — başarılı kabul edilir.
  if (res.status === 204) return undefined as T;

  let parsed: ApiEnvelope<T> | null = null;
  try {
    parsed = (await res.json()) as ApiEnvelope<T>;
  } catch {
    // JSON dönmediyse (HTML hata sayfası vs.) status code üzerinden raporla.
    if (!res.ok) {
      throw new ApiError(`HTTP ${res.status}`, res.status);
    }
    return undefined as T;
  }

  if (parsed && parsed.success === true) {
    return parsed.data;
  }

  // Başarısız envelope. `error` mesajını + ek alanları forward et.
  const errMessage =
    (parsed && "error" in parsed && typeof parsed.error === "string"
      ? parsed.error
      : null) ?? `HTTP ${res.status}`;

  // success/error dışındaki tüm alanlar `extra`'ya gider (field, detail, code, issues...).
  const extra: Record<string, unknown> = {};
  if (parsed && typeof parsed === "object") {
    for (const [k, v] of Object.entries(parsed)) {
      if (k !== "success" && k !== "error" && k !== "data") extra[k] = v;
    }
  }

  throw new ApiError(errMessage, res.status, extra);
}

// ---------------------------------------------------------------------------
// Public method-specific helper'lar
// ---------------------------------------------------------------------------

export function apiGet<T>(url: string, opts?: Omit<RequestOptions, "body">) {
  return request<T>(url, "GET", opts);
}

export function apiPost<T = unknown>(
  url: string,
  body?: unknown,
  opts?: Omit<RequestOptions, "body">
) {
  return request<T>(url, "POST", { ...opts, body });
}

export function apiPut<T = unknown>(
  url: string,
  body?: unknown,
  opts?: Omit<RequestOptions, "body">
) {
  return request<T>(url, "PUT", { ...opts, body });
}

export function apiPatch<T = unknown>(
  url: string,
  body?: unknown,
  opts?: Omit<RequestOptions, "body">
) {
  return request<T>(url, "PATCH", { ...opts, body });
}

export function apiDelete<T = unknown>(
  url: string,
  opts?: Omit<RequestOptions, "body">
) {
  return request<T>(url, "DELETE", opts);
}

// ---------------------------------------------------------------------------
// SWR fetcher — hook tarafıyla aynı envelope mantığını paylaşır.
// ---------------------------------------------------------------------------

/**
 * SWR fetcher'ı olarak kullanılabilen ince sarmalayıcı.
 * `useSWR(key, swrFetcher)` çağrısında `key` URL string'i olur.
 */
export const swrFetcher = <T>(url: string): Promise<T> => apiGet<T>(url);

// ---------------------------------------------------------------------------
// Binary download helper — PDF / XML / dosya indirme için.
// JSON envelope kullanmaz; doğrudan blob indirir + tarayıcı download'unu tetikler.
// ---------------------------------------------------------------------------

export async function downloadFile(url: string, fallbackFilename = "download"): Promise<void> {
  const res = await fetch(url);
  if (!res.ok) {
    // Hata cevapları JSON olabilir; envelope'un error mesajını almaya çalış.
    let message = `HTTP ${res.status}`;
    try {
      const data = (await res.json()) as ApiErrorEnvelope;
      if (data?.error) message = data.error;
    } catch {
      /* ignore */
    }
    throw new ApiError(message, res.status);
  }

  // Content-Disposition header'ından filename çek (varsa).
  const disposition = res.headers.get("Content-Disposition") ?? "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] ?? fallbackFilename;

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}
