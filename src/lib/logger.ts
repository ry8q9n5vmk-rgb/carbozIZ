/**
 * Merkezi log altyapısı.
 *
 * Dev'de:  human-readable, renkli console output (`[ERROR] mesaj { meta }`)
 * Prod'da: tek-satır JSON; Vercel / Railway / Datadog / Sentry gibi log
 *          toplayıcılar bu satırları otomatik parse eder.
 *
 * Kullanım:
 *
 *   import { logger } from "@/lib/logger";
 *
 *   logger.error("Tesis oluşturulamadı", { error: err, companyId });
 *   logger.warn("EORI doğrulanamadı", { taxId, reason });
 *   logger.info("ERP sync alındı", { rows: 250, source: "SAP" });
 *   logger.debug("Cache hit", { key });   // sadece dev'de
 *
 * `error` parametresi `Error` instance'ı ise mesaj + stack ayrı alanlarda
 * raporlanır → Sentry vb. araç stack'i otomatik tanır.
 *
 * Üçüncü taraf log servisi entegrasyonu (Sentry, Datadog) eklenecekse
 * `emit` fonksiyonu içine hook girilir; çağıran taraf değişmez.
 */

type LogLevel = "error" | "warn" | "info" | "debug";

interface LogMeta {
  /** Hata objesi otomatik olarak stack + name + message'a bölünür. */
  error?: unknown;
  /** Diğer serbest meta alanları (companyId, route, durationMs, vb.). */
  [key: string]: unknown;
}

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

/** ENV: LOG_LEVEL (error|warn|info|debug). Default: dev=debug, prod=info. */
function configuredLevel(): LogLevel {
  const raw = (process.env.LOG_LEVEL ?? "").toLowerCase();
  if (raw === "error" || raw === "warn" || raw === "info" || raw === "debug") {
    return raw;
  }
  return process.env.NODE_ENV === "production" ? "info" : "debug";
}

const ACTIVE_LEVEL = configuredLevel();
const IS_PROD = process.env.NODE_ENV === "production";

/** Error → düz veriye dönüştür (JSON-serializable). */
function serializeError(err: unknown): Record<string, unknown> | undefined {
  if (err == null) return undefined;
  if (err instanceof Error) {
    return {
      name: err.name,
      message: err.message,
      ...(err.stack ? { stack: err.stack } : {}),
    };
  }
  if (typeof err === "object") return err as Record<string, unknown>;
  return { value: String(err) };
}

function emit(level: LogLevel, msg: string, meta?: LogMeta): void {
  if (LEVEL_PRIORITY[level] > LEVEL_PRIORITY[ACTIVE_LEVEL]) return;

  const { error, ...rest } = meta ?? {};
  const payload: Record<string, unknown> = {
    ts: new Date().toISOString(),
    level,
    msg,
    ...rest,
  };
  const errMeta = serializeError(error);
  if (errMeta) payload.error = errMeta;

  if (IS_PROD) {
    // Tek satır JSON → log aggregator dostu.
    process.stdout.write(JSON.stringify(payload) + "\n");
    return;
  }

  // Dev: okunabilir format.
  const fn =
    level === "error"
      ? console.error
      : level === "warn"
        ? console.warn
        : console.log;
  const tag = `[${level.toUpperCase()}]`;
  if (Object.keys(rest).length === 0 && !errMeta) {
    fn(`${tag} ${msg}`);
  } else {
    fn(`${tag} ${msg}`, { ...rest, ...(errMeta ? { error: errMeta } : {}) });
  }
}

export const logger = {
  error: (msg: string, meta?: LogMeta) => emit("error", msg, meta),
  warn: (msg: string, meta?: LogMeta) => emit("warn", msg, meta),
  info: (msg: string, meta?: LogMeta) => emit("info", msg, meta),
  debug: (msg: string, meta?: LogMeta) => emit("debug", msg, meta),
};
