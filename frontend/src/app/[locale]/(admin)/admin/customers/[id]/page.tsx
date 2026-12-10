import { Suspense } from "react";
import CustomerDetailClient from "./CustomerDetailClient";

export const instant = false;

export default function CustomerDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[400px] items-center justify-center">
          Loading...
        </div>
      }
    >
      <CustomerDetailClient />
    </Suspense>
  );
}
