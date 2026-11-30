/** Products visible on buyer-facing pages (QC pass + live + approved seller). */
export const publicProductFilter = {
  isActive: true,
  qcStatus: "QC_PASS" as const,
  seller: { status: "APPROVED" as const },
};

export function isProductPubliclyVisible(product: {
  isActive: boolean;
  qcStatus?: string;
  seller?: { status: string } | null;
}): boolean {
  return (
    product.isActive &&
    product.qcStatus === "QC_PASS" &&
    product.seller?.status === "APPROVED"
  );
}
