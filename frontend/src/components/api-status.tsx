"use client";

import { useEffect, useState } from "react";

type State =
  | { kind: "loading" }
  | { kind: "ok"; database: string }
  | { kind: "error" };

export function ApiStatus() {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    fetch("/api/health")
      .then((res) => {
        if (!res.ok) throw new Error("Bad response");
        return res.json();
      })
      .then((data) => setState({ kind: "ok", database: data.database }))
      .catch(() => setState({ kind: "error" }));
  }, []);

  const styles = {
    loading: "bg-gray-100 text-gray-600",
    ok: "bg-green-100 text-green-800",
    error: "bg-red-100 text-red-800",
  }[state.kind];

  const label =
    state.kind === "loading"
      ? "Checking server..."
      : state.kind === "ok"
        ? `Server online (database ${state.database})`
        : "Server unreachable";

  return (
    <span className={`inline-block rounded-full px-3 py-1 text-sm ${styles}`}>
      {label}
    </span>
  );
}
