import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import generated from "@/lib/mongo-hosts.generated.json";
import { publicDbError } from "@/lib/public-db-error";

export async function GET() {
  const started = Date.now();
  try {
    const products = await prisma.product.count();
    return NextResponse.json({
      ok: true,
      service: "worthkart",
      db: "up",
      products,
      mongoHosts: generated.hosts?.length || 0,
      ms: Date.now() - started,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        service: "worthkart",
        db: "down",
        mongoHosts: generated.hosts?.length || 0,
        error: publicDbError(error),
        ms: Date.now() - started,
      },
      { status: 500 }
    );
  }
}
