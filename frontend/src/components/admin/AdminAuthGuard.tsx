
"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { getCurrentUser } from "@/services/auth.service";

type Props = {
  children: React.ReactNode;
};

export default function AdminAuthGuard({ children }: Props) {
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;

  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;

    const checkAdmin = async () => {
      try {
        const user = await getCurrentUser();

        if (!active) return;

        if (user.role !== "admin") {
          router.replace(`/${locale}/admin/login`);
          return;
        }

        setAuthorized(true);
      } catch {
        if (active) {
          router.replace(`/${locale}/admin/login`);
        }
      }
    };

    checkAdmin();

    return () => {
      active = false;
    };
  }, [locale, router]);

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
