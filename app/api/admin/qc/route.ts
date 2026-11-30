import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import type { Prisma, QcStatus } from "@/app/generated/prisma/client";

const QUEUE_STATUSES: QcStatus[] = ["QC_IN_PROGRESS", "ACTION_REQUIRED", "QC_ERROR"];
const ALL_STATUSES: QcStatus[] = [
  "DRAFT",
  "QC_IN_PROGRESS",
  "QC_ERROR",
  "QC_PASS",
  "ACTION_REQUIRED",
];

export async function GET(req: NextRequest) {
  try {
    await requireRole("ADMIN");
    const status = req.nextUrl.searchParams.get("status") || "queue";
    const requested = status.toUpperCase() as QcStatus;

    const where: Prisma.ProductWhereInput =
      status === "queue" || !ALL_STATUSES.includes(requested)
        ? { qcStatus: { in: QUEUE_STATUSES } }
        : { qcStatus: requested };

    const products = await prisma.product.findMany({
      where,
      include: {
        images: { take: 1, orderBy: { isPrimary: "desc" } },
        category: { select: { name: true } },
        seller: { select: { id: true, businessName: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 100,
    });

    const counts = await prisma.product.groupBy({
      by: ["qcStatus"],
      _count: { _all: true },
    });

    return NextResponse.json({
      products,
      counts: Object.fromEntries(counts.map((c) => [c.qcStatus, c._count._all])),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed";
    return NextResponse.json({ error: msg }, { status: msg.includes("Forbidden") || msg.includes("Unauthorized") ? 403 : 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireRole("ADMIN");
    const body = await req.json();
    const productId = String(body.productId || "");
    const action = String(body.action || "");
    const note = String(body.note || "").trim();

    if (!productId || !["approve", "fix"].includes(action)) {
      return NextResponse.json({ error: "productId and action (approve|fix) required" }, { status: 400 });
    }
    if (action === "fix" && note.length < 8) {
      return NextResponse.json({ error: "Write what the seller should fix (min 8 characters)" }, { status: 400 });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { seller: { select: { id: true, businessName: true } } },
    });
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

    if (action === "approve") {
      await prisma.$transaction([
        prisma.product.update({
          where: { id: productId },
          data: {
            qcStatus: "QC_PASS",
            isActive: true,
            qcNote: null,
            qcReviewedAt: new Date(),
          },
        }),
        prisma.sellerNotice.create({
          data: {
            sellerId: product.sellerId,
            title: "Listing approved — now live",
            message: `"${product.name}" QC pass ho gaya. Buyer ab store pe dekh sakte hain.`,
          },
        }),
      ]);
      return NextResponse.json({ ok: true, qcStatus: "QC_PASS" });
    }

    await prisma.$transaction([
      prisma.product.update({
        where: { id: productId },
        data: {
          qcStatus: "ACTION_REQUIRED",
          isActive: false,
          qcNote: note,
          qcReviewedAt: new Date(),
        },
      }),
      prisma.sellerNotice.create({
        data: {
          sellerId: product.sellerId,
          title: `Fix needed: ${product.name}`,
          message: `${note}\n\nCatalog → Edit karke theek karo, phir QC dubara check hoga.`,
        },
      }),
    ]);

    return NextResponse.json({ ok: true, qcStatus: "ACTION_REQUIRED" });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
