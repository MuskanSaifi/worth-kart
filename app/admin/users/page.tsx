import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminUserList } from "@/components/admin/AdminUserList";

export default async function AdminUsersPage() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      emailVerified: true,
      phoneVerified: true,
      createdAt: true,
      _count: { select: { orders: true } },
      sellerProfile: { select: { businessName: true } },
    },
  });

  return (
    <AdminShell
      title="Users"
      description="All buyer, seller and admin accounts registered on WorthKart."
    >
      <AdminUserList
        users={users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          phone: u.phone,
          role: u.role,
          emailVerified: u.emailVerified,
          phoneVerified: u.phoneVerified,
          createdAt: u.createdAt.toISOString(),
          orderCount: u._count.orders,
          shopName: u.sellerProfile?.businessName ?? null,
        }))}
      />
    </AdminShell>
  );
}
