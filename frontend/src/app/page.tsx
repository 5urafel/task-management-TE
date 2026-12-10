import { ApiStatus } from "@/components/api-status";
import { LandingActions } from "@/components/landing-actions";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="text-3xl font-bold sm:text-4xl">Smart Task Manager</h1>
      <p className="max-w-md text-gray-600">
        Organize tasks, track progress and get email reminders before your
        deadlines.
      </p>
      <LandingActions />
      <ApiStatus />
    </main>
  );
}
