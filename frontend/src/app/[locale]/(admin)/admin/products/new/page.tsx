import { Suspense } from "react";
import NewProductClient from "./NewProductClient";

export const instant = false;

export default function NewProductPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[400px] items-center justify-center">
          Loading...
        </div>
      }
    >
      <NewProductClient />
    </Suspense>
  );
}
