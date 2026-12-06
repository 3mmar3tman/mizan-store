
"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { getCurrentUser } from "@/services/auth.service";

type Props = {
  children: React.ReactNode;
};

export default function AdminAuthGuard({ children }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;

    const checkAdmin = async () => {
      try {
        const user = await getCurrentUser();

        if (!active) return;

        if (user.role !== "admin") {
          router.replace(`/${pathname.split("/")[1]}/admin/login`);
          return;
        }

        setAuthorized(true);
      } catch {
        if (active) {
          router.replace(`/${pathname.split("/")[1]}/admin/login`);
        }
      }
    };

    checkAdmin();

    return () => {
      active = false;
    };
  }, [pathname, router]);

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8f7f4]">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#e8e5dd] border-t-[#344536]" />
          <p className="mt-4 text-sm text-gray-500">
            Verifying admin access...
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
