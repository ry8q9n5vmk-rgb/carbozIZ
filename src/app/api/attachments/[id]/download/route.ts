import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { readFile } from "fs/promises";
import path from "path";
import { requireAuth } from "@/lib/api-guard";
import { notFound } from "@/lib/api-response";

const UPLOADS_ROOT = path.join(process.cwd(), "uploads");

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const g = await requireAuth();
  if (!g.ok) return g.response;

  const att = await prisma.attachment.findUnique({
    where: { id: params.id },
    include: {
      emissionEntry: {
        include: { emissionRecord: { include: { facility: true } } },
      },
    },
  });

  if (!att || att.emissionEntry.emissionRecord.facility.companyId !== g.companyId) {
    return notFound("Bulunamadı");
  }

  try {
    const fullPath = path.join(UPLOADS_ROOT, att.filePath);
    const buffer = await readFile(fullPath);
    // NOT: Bu route binary döndürür, JSON envelope kullanmaz; bu yüzden
    // ham `NextResponse` ile dönüyoruz. Hata yolları `notFound()` helper'ını
    // kullanır.
    return new NextResponse(buffer as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": att.fileType,
        "Content-Disposition": `inline; filename="${encodeURIComponent(att.fileName)}"`,
        "Content-Length": String(att.fileSize),
        "Cache-Control": "private, max-age=0, no-cache",
      },
    });
  } catch {
    return notFound("Dosya bulunamadı");
  }
}
