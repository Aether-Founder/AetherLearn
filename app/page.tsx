"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/hooks/useAuth";

/**
 * Canonical entry point.
 * - Authenticated users -> /dashboard (logged-in home)
 * - Guests             -> /landing  (marketing page)
 * The previous homepage UI is preserved at archive/pages/home-classic/page.tsx
 */
export default function Home() {
  const { user, loading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    router.replace(user ? "/dashboard" : "/landing");
  }, [user, loading, router]);

  return null;
}
