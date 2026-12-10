import { Suspense } from "react";
import OrderDetailClient from "./OrderDetailClient";

export const instant = false;

export default function OrderDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[400px] items-center justify-center">
          Loading...
        </div>
      }
    >
      <OrderDetailClient />
    </Suspense>
  );
}
