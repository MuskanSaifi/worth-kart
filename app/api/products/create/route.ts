import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { requireAppSeller } from "@/lib/app-auth";
import { productSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";
import { matchProductToCategory } from "@/lib/category-product-match";

async function resolveSellerUser(req: NextRequest) {
  const authHeader = req.headers.get("authorization") || "";
  if (authHeader.startsWith("Bearer ")) {
    const user = await requireAppSeller(req);
    return { id: user.id, role: user.role };
  }
  const session = await requireRole("SELLER", "ADMIN");
  return { id: session.user.id, role: session.user.role };
}

export async function POST(req: NextRequest) {
  try {
    const user = await resolveSellerUser(req);
    const body = await req.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: user.id },
    });
    if (!seller || seller.status !== "APPROVED") {
      return NextResponse.json(
        { error: "Seller account not approved" },
        { status: 403 }
      );
    }

    const data = parsed.data;

    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
      include: { _count: { select: { children: true } } },
    });
    if (!category) {
      return NextResponse.json({ error: "Category not found" }, { status: 400 });
    }
    if (category._count.children > 0) {
      return NextResponse.json(
        { error: "Please select the final subcategory (leaf category) for your product" },
        { status: 400 }
      );
    }

    const all = await prisma.category.findMany({
      where: { isActive: true },
      include: { _count: { select: { children: true } } },
    });
    const match = matchProductToCategory({
      productName: data.name,
      description: data.description,
      brand: data.brand,
      tags: data.tags,
      categoryId: category.id,
      categoryName: category.name,
      categoryKeywords: category.keywords,
      all,
    });
    if (!match.ok) {
      return NextResponse.json(
        {
          error: match.error,
          code: "CATEGORY_MISMATCH",
          suggestions: match.suggestions.map((s) => ({
            id: s.id,
            name: s.name,
            breadcrumb: s.breadcrumb,
            breadcrumbText: s.breadcrumbText,
          })),
        },
        { status: 400 }
      );
    }

    const discount = Math.round(((data.mrp - data.price) / data.mrp) * 100);
    let slug = slugify(data.name);
    const existing = await prisma.product.findUnique({ where: { slug } });
    if (existing) slug = `${slug}-${Date.now()}`;

    const product = await prisma.product.create({
      data: {
        name: data.name,
        slug,
        description: data.description,
        price: data.price,
        mrp: data.mrp,
        discount,
        stock: data.stock,
        categoryId: data.categoryId,
        sellerId: seller.id,
        brand: data.brand,
        tags: data.tags || null,
        catalogFileId: `WK${Date.now().toString(36).toUpperCase()}`,
        qcStatus: "QC_IN_PROGRESS",
        isActive: false,
        qcNote: null,
        images: {
          create: data.images.map((img, i) => ({
            url: img.url,
            publicId: img.publicId,
            isPrimary: i === 0,
            alt: data.name,
          })),
        },
      },
      include: { images: true },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed";
    return NextResponse.json({ error: msg }, { status: msg === "Forbidden" || msg === "Unauthorized" ? 403 : 500 });
  }
}
