export type ErrorBody = {
  message?: string | string[];
  retryAfter?: number;
  errors?: { field: string; message: string }[];
};

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public body?: ErrorBody | null,
  ) {
    super(message);
  }
}

type Options = { method?: string; body?: unknown };

/** Calls the backend through the Next.js /api proxy (first-party cookies). */
export async function api<T = unknown>(
  path: string,
  options: Options = {},
): Promise<T> {
  const hasBody = options.body !== undefined;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: options.method ?? (hasBody ? "POST" : "GET"),
      headers: hasBody ? { "Content-Type": "application/json" } : undefined,
      body: hasBody ? JSON.stringify(options.body) : undefined,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Cannot reach the server. Check your connection.", 0);
  }

  const data = (await res.json().catch(() => null)) as (T & ErrorBody) | null;

  if (!res.ok) {
    const raw = (data as ErrorBody | null)?.message;
    const message = Array.isArray(raw) ? raw.join(", ") : raw;
    throw new ApiError(
      message ?? "Something went wrong",
      res.status,
      data as ErrorBody | null,
    );
  }
  return data as T;
}
