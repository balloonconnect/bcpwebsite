import type { Metadata } from "next";
import AccountForms from "@/components/AccountForms";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-md px-6 pt-36 md:pt-44">
      <AccountForms />
    </div>
  );
}
