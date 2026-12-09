import Link from "next/link";
import { ApiStatus } from "@/components/api-status";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="text-3xl font-bold sm:text-4xl">Smart Task Manager</h1>
      <p className="max-w-md text-gray-600">
        Organize tasks, track progress and get email reminders before your
        deadlines.
      </p>

      <div className="flex gap-3">
        <Link
          href="/login"
          className="rounded-md bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700"
        >
          Log in
        </Link>
        <Link
          href="/register"
          className="rounded-md border border-gray-300 px-5 py-2 font-medium hover:bg-gray-50"
        >
          Register
        </Link>
      </div>

      <ApiStatus />
    </main>
  );
}
