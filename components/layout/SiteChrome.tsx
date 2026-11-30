"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function SiteChrome({
  header,
  children,
  seoFooter,
  footer,
}: {
  header: ReactNode;
  children: ReactNode;
  seoFooter: ReactNode;
  footer: ReactNode;
}) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  return (
    <>
      {!isAdmin && header}
      <main className="flex-1">{children}</main>
      {!isAdmin && seoFooter}
      {!isAdmin && footer}
    </>
  );
}
