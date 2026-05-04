import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { revalidateDashboard } from "@/lib/revalidate";
import { requireAuth } from "@/lib/api-guard";
import { ok, badRequest, notFound } from "@/lib/api-response";
import type { Prisma } from "@prisma/client";

const UPLOADS_ROOT = path.join(process.cwd(), "uploads");
const MAX_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

// POST: multipart/form-data with `file` and `entryId`
export async function POST(req: NextRequest) {
  const g = await requireAuth({ write: true });
  if (!g.ok) return g.response;

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const entryId = formData.get("entryId") as string | null;

  if (!file || !entryId) {
    return badRequest("file ve entryId zorunludur");
  }

  if (file.size > MAX_SIZE) {
    return badRequest("Dosya 10MB'tan büyük olamaz");
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return badRequest("Sadece PDF veya görsel yükleyebilirsiniz");
  }

  // Verify entry belongs to company
  const entry = await prisma.emissionEntry.findUnique({
    where: { id: entryId },
    include: { emissionRecord: { include: { facility: true } } },
  });
  if (!entry || entry.emissionRecord.facility.companyId !== g.companyId) {
    return notFound("Kayıt bulunamadı");
  }

  // Save file: uploads/<companyId>/<entryId>/<uuid>-<filename>
  const dir = path.join(UPLOADS_ROOT, g.companyId, entryId);
  await mkdir(dir, { recursive: true });

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const uniqueName = `${crypto.randomUUID()}-${safeName}`;
  const fullPath = path.join(dir, uniqueName);

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(fullPath, buffer);

  // Store relative path
  const relPath = path
    .relative(UPLOADS_ROOT, fullPath)
    .split(path.sep)
    .join("/");

  const attachment = await prisma.attachment.create({
    data: {
      emissionEntryId: entryId,
      fileName: file.name,
      filePath: relPath,
      fileType: file.type,
      fileSize: file.size,
    },
  });

  revalidateDashboard();
  return ok(attachment);
}

// GET: list attachments for an entry or recordId (?entryId=... or ?recordId=...)
export async function GET(req: NextRequest) {
  const g = await requireAuth();
  if (!g.ok) return g.response;

  const { searchParams } = new URL(req.url);
  const entryId = searchParams.get("entryId");
  const recordId = searchParams.get("recordId");

  // Şirket sahipliği zorunlu — attachment ancak kullanıcının şirketinin
  // bir EmissionRecord'una bağlıysa görünür.
  const where: Prisma.AttachmentWhereInput = {
    emissionEntry: {
      emissionRecord: {
        facility: { companyId: g.companyId },
        ...(recordId ? { id: recordId } : {}),
      },
    },
    ...(entryId ? { emissionEntryId: entryId } : {}),
  };

  const attachments = await prisma.attachment.findMany({
    where,
    orderBy: { uploadedAt: "desc" },
    include: {
      emissionEntry: {
        select: {
          id: true,
          category: true,
          emissionRecordId: true,
        },
      },
    },
  });

  return ok(attachments);
}

// DELETE: ?id=...
export async function DELETE(req: NextRequest) {
  const g = await requireAuth({ write: true });
  if (!g.ok) return g.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return badRequest("ID gerekli");

  const att = await prisma.attachment.findUnique({
    where: { id },
    include: {
      emissionEntry: {
        include: { emissionRecord: { include: { facility: true } } },
      },
    },
  });
  if (!att || att.emissionEntry.emissionRecord.facility.companyId !== g.companyId) {
    return notFound("Bulunamadı");
  }

  // Best-effort: remove file
  try {
    const { unlink } = await import("fs/promises");
    await unlink(path.join(UPLOADS_ROOT, att.filePath));
  } catch {
    // ignore
  }

  await prisma.attachment.delete({ where: { id } });
  revalidateDashboard();
  return ok({ deleted: true });
}
