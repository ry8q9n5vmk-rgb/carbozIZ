"use client";

import useSWR, { mutate as globalMutate, type SWRConfiguration, type Key } from "swr";
import { useCallback, useState } from "react";
import { swrFetcher, ApiError, apiPost, apiPut, apiPatch, apiDelete } from "./api";

/**
 * SWR tabanlı veri-fetch ve mutation hook'ları.
 *
 * Önceden 15+ sayfada şu örüntü vardı:
 *
 *   const [data, setData] = useState<T | null>(null);
 *   const [loading, setLoading] = useState(true);
 *   const [error, setError] = useState<string | null>(null);
 *   useEffect(() => {
 *     fetch(url).then(r => r.json()).then(d => setData(d.data)).finally(() => setLoading(false));
 *   }, []);
 *
 * Artık:
 *
 *   const { data, isLoading, error, refresh } = useApi<Facility[]>("/api/facilities");
 *
 * Mutation tarafında:
 *
 *   const { trigger, isPending } = useApiMutation<Facility, NewFacility>(
 *     "/api/facilities",
 *     "POST",
 *     { invalidate: ["/api/facilities", "/api/dashboard"] }
 *   );
 *   await trigger({ name, city });
 */

// ---------------------------------------------------------------------------
// useApi — GET hook'u, SWR cache + revalidation kullanır.
// ---------------------------------------------------------------------------

export interface UseApiResult<T> {
  data: T | undefined;
  error: ApiError | undefined;
  isLoading: boolean;
  /** SWR'in `isValidating` alanı — arka planda yenileniyor mu? */
  isValidating: boolean;
  /** Manuel refresh (örn. mutation sonrası). */
  refresh: () => Promise<T | undefined>;
  /** Optimistic update için; SWR cache'ini direkt değiştir. */
  mutate: (data?: T | Promise<T>, revalidate?: boolean) => Promise<T | undefined>;
}

/**
 * Tek endpoint'i SWR ile cache'leyerek okur.
 *
 * `key` null/undefined ise hook fetch yapmaz (conditional fetching) — örn.
 * session yüklenmeden önce bir endpoint'i sorgulamak istemiyorsak.
 */
export function useApi<T>(
  key: Key,
  config?: SWRConfiguration<T, ApiError>
): UseApiResult<T> {
  const swr = useSWR<T, ApiError>(key, swrFetcher, {
    // Sayfa odağa gelince fokuslu yenileme — bilgisi taze tut.
    revalidateOnFocus: true,
    // Hata varken sürekli yeniden denemeyi disable et (ApiError taşan tek seferlik hatadır).
    shouldRetryOnError: (err) => !(err instanceof ApiError),
    ...config,
  });

  return {
    data: swr.data,
    error: swr.error,
    isLoading: swr.isLoading,
    isValidating: swr.isValidating,
    refresh: () => swr.mutate(),
    mutate: swr.mutate,
  };
}

// ---------------------------------------------------------------------------
// useApiMutation — POST/PUT/PATCH/DELETE için.
// SWR'in `useSWRMutation`'ını kullanmadık çünkü payload'lı çağrılar +
// invalidate semantiği bizim ihtiyacımıza daha doğrudan oturuyor.
// ---------------------------------------------------------------------------

export type MutationMethod = "POST" | "PUT" | "PATCH" | "DELETE";

export interface UseApiMutationOptions<TResult> {
  /**
   * Mutation başarılı olduğunda invalidate edilecek SWR key'leri (URL'ler).
   * Bunlar `useApi(key)` ile cache'lenmiş endpoint'lerin yenilenmesini sağlar.
   * String veya prefix; SWR cache'i exact match yapar.
   */
  invalidate?: Key | Key[];
  onSuccess?: (data: TResult) => void;
  onError?: (err: ApiError) => void;
}

export interface UseApiMutationResult<TResult, TInput> {
  trigger: (input?: TInput) => Promise<TResult>;
  isPending: boolean;
  error: ApiError | null;
  /** Son başarılı yanıt (UI'da inline göstermek istenirse). */
  data: TResult | null;
  reset: () => void;
}

/**
 * URL + HTTP method ile bir mutation hook'u oluştur.
 *
 * `dynamicUrl` true verilirse url bir fonksiyon olarak çözülür (`(input) => string`)
 * → /api/users/[id] gibi path-param'lı endpoint'ler için kullanışlı.
 */
export function useApiMutation<TResult = unknown, TInput = unknown>(
  url: string | ((input: TInput) => string),
  method: MutationMethod,
  options: UseApiMutationOptions<TResult> = {}
): UseApiMutationResult<TResult, TInput> {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [data, setData] = useState<TResult | null>(null);

  const trigger = useCallback(
    async (input?: TInput): Promise<TResult> => {
      setIsPending(true);
      setError(null);
      try {
        const resolvedUrl = typeof url === "function" ? url(input as TInput) : url;
        let result: TResult;
        switch (method) {
          case "POST":
            result = await apiPost<TResult>(resolvedUrl, input);
            break;
          case "PUT":
            result = await apiPut<TResult>(resolvedUrl, input);
            break;
          case "PATCH":
            result = await apiPatch<TResult>(resolvedUrl, input);
            break;
          case "DELETE":
            result = await apiDelete<TResult>(resolvedUrl);
            break;
        }
        setData(result);

        // Belirlenen SWR cache key'lerini yenile (paralel).
        if (options.invalidate) {
          const keys = Array.isArray(options.invalidate)
            ? options.invalidate
            : [options.invalidate];
          await Promise.all(keys.map((k) => globalMutate(k)));
        }

        options.onSuccess?.(result);
        return result;
      } catch (err) {
        const apiErr =
          err instanceof ApiError ? err : new ApiError(String(err), 0);
        setError(apiErr);
        options.onError?.(apiErr);
        throw apiErr;
      } finally {
        setIsPending(false);
      }
    },
    // url + method + invalidate referansları kullanıcı seviyesinde stabil
    // tutulmalı (useMemo gerekirse) — mutation hook'unun sözleşmesidir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [url, method, JSON.stringify(options.invalidate)]
  );

  const reset = useCallback(() => {
    setError(null);
    setData(null);
  }, []);

  return { trigger, isPending, error, data, reset };
}

// ---------------------------------------------------------------------------
// Convenience: global cache'i direkt invalidate etmek için yeniden export.
// Mutation kapsamı dışında (örn. websocket event'i) cache yenileyebiliriz.
// ---------------------------------------------------------------------------

export { globalMutate as invalidateApi };
