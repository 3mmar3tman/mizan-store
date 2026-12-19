
"use client";

import { useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";

type Props = {
  children: React.ReactNode;
};

export default function AdminAuthGuard({ children }: Props) {
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;

  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user?.role !== "admin") {
      router.replace(`/${locale}/admin/login`);
    }
  }, [locale, loading, router, user]);

  if (loading || user?.role !== "admin") {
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
