import type { Metadata } from "next";
import CartPageView from "@/components/CartPageView";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-site px-6 pt-36 md:px-10 md:pt-44">
      <CartPageView />
    </div>
  );
}
