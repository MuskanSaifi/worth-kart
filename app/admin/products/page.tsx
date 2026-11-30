import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminProductList } from "@/components/admin/AdminProductList";

export default async function AdminProductsPage() {
  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      mrp: true,
      stock: true,
      isActive: true,
      qcStatus: true,
      createdAt: true,
      category: { select: { name: true } },
      seller: { select: { businessName: true } },
      images: {
        orderBy: { isPrimary: "desc" },
        take: 1,
        select: { url: true },
      },
    },
  });

  return (
    <AdminShell
      title="Products"
      description="Every catalog item listed by sellers. Open a product to view it on the store."
    >
      <AdminProductList
        products={products.map((p) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          price: p.price,
          mrp: p.mrp,
          stock: p.stock,
          isActive: p.isActive,
          qcStatus: p.qcStatus,
          image: p.images[0]?.url ?? null,
          categoryName: p.category.name,
          sellerName: p.seller.businessName,
          createdAt: p.createdAt.toISOString(),
        }))}
      />
    </AdminShell>
  );
}
