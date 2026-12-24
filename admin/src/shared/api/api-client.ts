import { apiFetch } from "@/shared/lib/auth";
import { readError } from "@/shared/lib/api-error";

type Query = Record<string, string | number | undefined>;
type Options = { method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE"; body?: unknown; query?: Query };

/** Satu pintu request JSON: query string, body, dan pesan error seragam. */
export async function apiRequest<T>(path: string, { method = "GET", body, query }: Options = {}): Promise<T> {
  const params = new URLSearchParams();
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  });
  const url = params.size ? `${path}?${params}` : path;
  const response = await apiFetch(url, {
    method,
    ...(body instanceof FormData
      ? { body }
      : body !== undefined && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new Error(await readError(response));
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export function toErrorMessage(error: unknown, fallback = "Silakan coba kembali.") {
  return error instanceof Error ? error.message : fallback;
}

/** Untuk berkas (foto, dokumen, lampiran). */
export async function apiBlob(path: string) {
  const response = await apiFetch(path);
  if (!response.ok) throw new Error(await readError(response));
  return response.blob();
}
