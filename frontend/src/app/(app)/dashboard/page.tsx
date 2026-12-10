"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    toast.success("Logged out");
    router.replace("/login");
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Hello, {user?.name}</h1>
        <button
          onClick={handleLogout}
          className="rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100"
        >
          Log out
        </button>
      </div>
      <p className="text-gray-600">
        Dashboard coming in Phase 4. You are logged in as {user?.email}.
      </p>
    </main>
  );
}
