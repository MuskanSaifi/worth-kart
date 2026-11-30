"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderTree,
  Users,
  FileText,
  Store,
  ShoppingBag,
  ImageIcon,
  ScrollText,
  Search,
  Wallet,
  Package,
  ClipboardCheck,
  ExternalLink,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
};

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true }],
  },
  {
    label: "Marketplace",
    items: [
      { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
      { href: "/admin/users", label: "Users", icon: Users },
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/qc", label: "Catalog QC", icon: ClipboardCheck },
      { href: "/admin/sellers", label: "Sellers", icon: Store },
      { href: "/admin/payouts", label: "Payouts", icon: Wallet },
    ],
  },
  {
    label: "Storefront",
    items: [
      { href: "/admin/homepage", label: "Homepage", icon: ImageIcon },
      { href: "/admin/categories", label: "Categories", icon: FolderTree },
      { href: "/admin/blogs", label: "Blogs", icon: FileText },
      { href: "/admin/pages", label: "Footer Pages", icon: ScrollText },
      { href: "/admin/seo-footer", label: "SEO Content", icon: Search },
    ],
  },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="space-y-5">
      {navGroups.map((group) => (
        <div key={group.label}>
          <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white/40">
            {group.label}
          </p>
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item.href, item.exact);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-white text-primary shadow-sm"
                      : "text-white/75 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <Icon size={16} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function AdminShell({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f4f5fb] lg:flex">
      <aside className="hidden lg:flex w-[250px] shrink-0 flex-col bg-[#1a1233] text-white min-h-screen sticky top-0">
        <div className="px-4 py-5 border-b border-white/10">
          <Link href="/admin" className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-500 to-primary flex items-center justify-center font-black">
              W
            </div>
            <div>
              <p className="font-bold text-sm leading-tight">WorthKart</p>
              <p className="text-[11px] text-white/50">Admin console</p>
            </div>
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <NavLinks pathname={pathname} />
        </div>
        <div className="p-4 border-t border-white/10">
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 px-3 py-2 text-xs font-semibold text-white/80"
          >
            View store <ExternalLink size={12} />
          </Link>
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        <header className="lg:hidden sticky top-0 z-30 bg-[#1a1233] text-white px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-white/50">WorthKart Admin</p>
            <p className="font-semibold">{title}</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center"
            aria-label="Menu"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </header>

        {open && (
          <div className="lg:hidden bg-[#1a1233] text-white px-3 pb-4">
            <NavLinks pathname={pathname} onNavigate={() => setOpen(false)} />
            <Link
              href="/"
              className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold"
            >
              View store <ExternalLink size={12} />
            </Link>
          </div>
        )}

        <div className="px-4 py-6 lg:px-8 lg:py-7 max-w-6xl">
          <div className="hidden lg:block mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
            {description && <p className="text-sm text-slate-500 mt-1">{description}</p>}
          </div>
          <div className="lg:hidden mb-4">
            {description && <p className="text-sm text-slate-500">{description}</p>}
          </div>
          <div className="space-y-5">{children}</div>
        </div>
      </div>
    </div>
  );
}
