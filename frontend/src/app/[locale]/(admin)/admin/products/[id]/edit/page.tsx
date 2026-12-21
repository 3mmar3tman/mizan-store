import { Suspense } from "react";
import EditProductClient from "./EditProductClient";

export const instant = false;

export default function EditProductPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[400px] items-center justify-center">
          Loading...
        </div>
      }
    >
      <EditProductClient />
    </Suspense>
  );
}