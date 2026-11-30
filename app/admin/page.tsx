import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin/AdminShell";
import Link from "next/link";
import {
  Users,
  Package,
  ShoppingBag,
  FileText,
  Store,
  Wallet,
  ImageIcon,
  FolderTree,
  ScrollText,
  Search,
  ArrowRight,
} from "lucide-react";
import { syncPendingAutoApprovals } from "@/lib/seller";

export default async function AdminDashboardPage() {
  await syncPendingAutoApprovals();

  const [users, sellers, products, orders, blogs, pendingSellers, pendingQc] = await Promise.all([
    prisma.user.count(),
    prisma.sellerProfile.count(),
    prisma.product.count(),
    prisma.order.count(),
    prisma.blog.count(),
    prisma.sellerProfile.count({ where: { status: "PENDING" } }),
    prisma.product.count({
      where: { qcStatus: { in: ["QC_IN_PROGRESS", "ACTION_REQUIRED", "QC_ERROR"] } },
    }),
  ]);

  const stats = [
    { label: "Users", value: users, href: "/admin/users", icon: Users, tint: "bg-sky-50 text-sky-700" },
    { label: "Sellers", value: sellers, href: "/admin/sellers", icon: Store, tint: "bg-violet-50 text-violet-700" },
    { label: "Products", value: products, href: "/admin/products", icon: Package, tint: "bg-emerald-50 text-emerald-700" },
    { label: "Orders", value: orders, href: "/admin/orders", icon: ShoppingBag, tint: "bg-orange-50 text-orange-700" },
    { label: "Blogs", value: blogs, href: "/admin/blogs", icon: FileText, tint: "bg-pink-50 text-pink-700" },
  ];

  const actions = [
    { title: "Orders", desc: "Statuses, AWB and delivery", href: "/admin/orders", icon: ShoppingBag },
    { title: "Users", desc: "Buyers, sellers and admins", href: "/admin/users", icon: Users },
    { title: "Catalog QC", desc: "Approve listings or tell seller what to fix", href: "/admin/qc", icon: Package },
    { title: "Products", desc: "Full catalog and live listings", href: "/admin/products", icon: Package },
    { title: "Sellers", desc: "Approve, GST/PAN and shops", href: "/admin/sellers", icon: Store },
    { title: "Payouts", desc: "Mark weekly settlements paid", href: "/admin/payouts", icon: Wallet },
    { title: "Homepage", desc: "Hero, promos and banners", href: "/admin/homepage", icon: ImageIcon },
    { title: "Categories", desc: "Category tree for products", href: "/admin/categories", icon: FolderTree },
    { title: "Blogs", desc: "SEO posts with hero images", href: "/admin/blogs", icon: FileText },
    { title: "Footer Pages", desc: "Privacy, terms and FAQ", href: "/admin/pages", icon: ScrollText },
    { title: "SEO Content", desc: "About + keyword directory", href: "/admin/seo-footer", icon: Search },
  ];

  return (
    <AdminShell
      title="Dashboard"
      description="Marketplace snapshot and shortcuts."
    >
      {(pendingSellers > 0 || pendingQc > 0) && (
        <div className="space-y-2">
          {pendingSellers > 0 && (
            <Link
              href="/admin/sellers"
              className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm"
            >
              <span className="font-semibold text-amber-800">
                {pendingSellers} seller{pendingSellers === 1 ? "" : "s"} waiting for approval
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                Review <ArrowRight size={14} />
              </span>
            </Link>
          )}
          {pendingQc > 0 && (
            <Link
              href="/admin/qc"
              className="flex items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm"
            >
              <span className="font-semibold text-blue-800">
                {pendingQc} listing{pendingQc === 1 ? "" : "s"} in catalog QC queue
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                Review <ArrowRight size={14} />
              </span>
            </Link>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.label}
              href={s.href}
              className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.45)] hover:-translate-y-0.5 hover:shadow-md transition-all"
            >
              <div className={`h-10 w-10 rounded-xl ${s.tint} flex items-center justify-center mb-3`}>
                <Icon size={18} />
              </div>
              <p className="text-2xl font-bold text-slate-900">{s.value}</p>
              <p className="text-sm text-slate-500 mt-0.5">{s.label}</p>
            </Link>
          );
        })}
      </div>

      <div>
        <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wide mb-3">Quick actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {actions.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 hover:border-primary/30 hover:shadow-md transition-all group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="h-9 w-9 rounded-xl bg-violet-50 text-primary flex items-center justify-center">
                    <Icon size={16} />
                  </div>
                  <ArrowRight size={16} className="text-slate-300 group-hover:text-primary mt-1" />
                </div>
                <h3 className="font-semibold mt-3 text-slate-900">{card.title}</h3>
                <p className="text-sm text-slate-500 mt-1">{card.desc}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </AdminShell>
  );
}
