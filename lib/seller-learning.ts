export const SELLER_TOUR_STORAGE_KEY = "worthkart_seller_learning_v1";
export const SELLER_TOUR_EVENT = "worthkart-start-seller-tour";
export type SellerTourId = "hub" | "orders";

export type SellerLearningStep = {
  id: string;
  title: string;
  body: string;
  /** Matches data-tour="..." on sidebar / dashboard / mobile nav */
  target?: string;
  href?: string;
  hrefLabel?: string;
};

/** Sequential “how the seller hub works” — warehouse → catalog → orders → money. */
export const SELLER_LEARNING_STEPS: SellerLearningStep[] = [
  {
    id: "welcome",
    title: "Seller Hub kaise chalta hai",
    body: "Customer WorthKart ko pay karta hai. Aap product list, pack aur ship karte ho. Courier deliver karta hai. Delivered ke baad aapko ~90% milta hai (10% platform commission).",
  },
  {
    id: "setup",
    title: "Pehle account setup",
    body: "GST, PAN, bank account aur pickup address complete karein. Bina warehouse address ke courier pickup nahi hoga.",
    target: "setup",
    href: "/seller/warehouse",
    hrefLabel: "Open Warehouse",
  },
  {
    id: "warehouse",
    title: "Warehouse = pickup point",
    body: "Yahan apna godown / shop address save karein. Shiprocket isi address se parcel uthata hai. Address badle to yahi update karein.",
    target: "warehouse",
    href: "/seller/warehouse",
    hrefLabel: "Open Warehouse",
  },
  {
    id: "catalog",
    title: "Catalog me product list karein",
    body: "Sahi subcategory search karke product add karein (Sarees, Earbuds…). Category nahi mili to Admin se request karein. Galat category me listing save nahi hogi.",
    target: "catalog",
    href: "/seller/catalog",
    hrefLabel: "Open Catalog",
  },
  {
    id: "add-product",
    title: "Naya product yahan se",
    body: "Add product → category search → photos, price, stock. Leaf category (last subcategory) select karni zaroori hai.",
    target: "add-product",
    href: "/seller/products/new",
    hrefLabel: "Add product",
  },
  {
    id: "orders",
    title: "Order aaya to kya karein",
    body: "Orders → Mark Packed → label box ke BAHAR chipkao → invoice print karke box ke ANDAR rakho → Mark Shipped. Live courier Out for Delivery / Delivered khud update karta hai.",
    target: "orders",
    href: "/seller/orders",
    hrefLabel: "Open Orders",
  },
  {
    id: "labels",
    title: "Shipping label",
    body: "Packed / Confirmed orders ki barcode label yahan se download karein. Wahi sticker parcel pe lagta hai taaki courier pickup kar sake.",
    target: "packaging",
    href: "/seller/packaging",
    hrefLabel: "Open Labels",
  },
  {
    id: "payments",
    title: "Payout kab milta hai",
    body: "Paisa customer WorthKart ko deta hai. Order Delivered hone ke baad aapka hissa Payments me Pending dikhta hai. Invoice buyer ko Shipped ke baad milta hai.",
    target: "payments",
    href: "/seller/payments",
    hrefLabel: "Open Payments",
  },
  {
    id: "todos",
    title: "Roz ka To Do",
    body: "Pending orders, labels, out-of-stock aur low stock yahan dikhte hain. Subah yahi check karein — jo number > 0 ho uspe click karke clear karein.",
    target: "todos",
  },
  {
    id: "support",
    title: "Help chahiye?",
    body: "Notices me platform updates aate hain. Support me packing, payouts aur FAQs hain. Ye learning tour kabhi bhi “Learn dashboard” se dubara chala sakte ho.",
    target: "support",
    href: "/seller/support",
    hrefLabel: "Open Support",
  },
];

export const SELLER_ORDERS_LEARNING_STEPS: SellerLearningStep[] = [
  {
    id: "orders-welcome",
    title: "Order aaya — 4 steps",
    body: "Packed mark karo → label print karke box ke UPAR chipkao → invoice print karke ANDAR rakho → Shipped mark karo. Delivered courier OTP se hota hai.",
    target: "orders-howto",
  },
  {
    id: "orders-pack",
    title: "1. Mark Packed",
    body: "Product ready ho to Packed dabao. Isse AWB number banta hai aur shipping label ready hoti hai.",
    target: "orders-pack",
  },
  {
    id: "orders-label",
    title: "2. Print label",
    body: "PDF print karo, dotted line se kaato, box ke UPAR chipkao. Barcode pe tape mat lagana. Courier yahi scan karega.",
    target: "orders-label",
  },
  {
    id: "orders-invoice",
    title: "3. Print invoice",
    body: "Tax invoice print karke box ke ANDAR daalo — bahar mat chipkao. Customer ko bill parcel me milna chahiye.",
    target: "orders-invoice",
  },
  {
    id: "orders-ship",
    title: "4. Mark Shipped",
    body: "Parcel pack + label + invoice ke baad Shipped dabao. Uske baad pickup courier karega. Aap Delivered nahi dabate.",
    target: "orders-ship",
  },
];

export const SELLER_TOURS: Record<SellerTourId, SellerLearningStep[]> = {
  hub: SELLER_LEARNING_STEPS,
  orders: SELLER_ORDERS_LEARNING_STEPS,
};
