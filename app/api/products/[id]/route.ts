import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { deleteManyFromCloudinary, getPublicIdFromUrl } from "@/lib/cloudinary";
import { productSchema } from "@/lib/validations";
import { calculateDiscount } from "@/lib/utils";

async function loadOwnedProduct(id: string, userId: string, role: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      images: { orderBy: { isPrimary: "desc" } },
      category: { select: { id: true, name: true } },
      seller: true,
    },
  });
  if (!product) return { error: "Product not found" as const, status: 404 as const, product: null };
  if (role === "SELLER") {
    const seller = await prisma.sellerProfile.findUnique({ where: { userId } });
    if (!seller || product.sellerId !== seller.id) {
      return { error: "Forbidden" as const, status: 403 as const, product: null };
    }
  }
  return { product, error: null, status: 200 as const };
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireRole("SELLER", "ADMIN");
    const { id } = await params;
    const result = await loadOwnedProduct(id, session.user.id, session.user.role);
    if (!result.product) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ product: result.product });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed";
    return NextResponse.json({ error: msg }, { status: msg === "Forbidden" || msg === "Unauthorized" ? 403 : 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireRole("SELLER", "ADMIN");
    const { id } = await params;
    const result = await loadOwnedProduct(id, session.user.id, session.user.role);
    if (!result.product) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const parsed = productSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }
    const data = parsed.data;

    await prisma.productImage.deleteMany({ where: { productId: id } });
    const product = await prisma.product.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        price: data.price,
        mrp: data.mrp,
        discount: calculateDiscount(data.mrp, data.price),
        stock: data.stock,
        categoryId: data.categoryId,
        brand: data.brand,
        tags: data.tags || null,
        qcStatus: "QC_IN_PROGRESS",
        isActive: false,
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

    return NextResponse.json({ product });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed";
    return NextResponse.json({ error: msg }, { status: msg === "Forbidden" || msg === "Unauthorized" ? 403 : 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireRole("SELLER", "ADMIN");
    const { id } = await params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        images: true,
        seller: true,
        _count: { select: { orderItems: true } },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    if (session.user.role === "SELLER") {
      const seller = await prisma.sellerProfile.findUnique({
        where: { userId: session.user.id },
      });
      if (!seller || product.sellerId !== seller.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    if (product._count.orderItems > 0) {
      return NextResponse.json(
        { error: "Cannot delete — this product has orders. Deactivate it instead." },
        { status: 400 }
      );
    }

    const publicIds = product.images
      .map((img) => img.publicId || getPublicIdFromUrl(img.url))
      .filter((id): id is string => !!id);

    await deleteManyFromCloudinary(publicIds);

    await prisma.productImage.deleteMany({ where: { productId: id } });
    await prisma.cartItem.deleteMany({ where: { productId: id } });
    await prisma.wishlistItem.deleteMany({ where: { productId: id } });
    await prisma.review.deleteMany({ where: { productId: id } });
    await prisma.product.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed";
    return NextResponse.json(
      { error: msg },
      { status: msg === "Forbidden" ? 403 : 500 }
    );
  }
}
