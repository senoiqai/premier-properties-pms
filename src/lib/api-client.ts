import { withGlobalLoader } from "@/lib/global-loader";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/v1";

export const IS_MOCK_MODE =
  (process.env.NEXT_PUBLIC_USE_MOCK_DATA ?? "true") !== "false";

export class ApiError extends Error {
  status: number;
  details?: unknown;
  code?: string;
  requestId?: string;

  constructor(
    message: string,
    status: number,
    details?: unknown,
    code?: string,
    requestId?: string
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
    this.code = code;
    this.requestId = requestId;
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined | null>;
  skipLoader?: boolean;
  skipCache?: boolean;
}

const GET_CACHE_TTL_MS = 30_000;
const getResponseCache = new Map<string, { data: unknown; expiresAt: number }>();
const inFlightGets = new Map<string, Promise<unknown>>();

export function invalidateApiCache(pathPrefix?: string): void {
  if (!pathPrefix) {
    getResponseCache.clear();
    return;
  }
  for (const key of getResponseCache.keys()) {
    if (key.includes(pathPrefix)) {
      getResponseCache.delete(key);
    }
  }
}

export async function apiFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const method = (init?.method ?? "GET").toUpperCase();
  if (method !== "GET") {
    invalidateApiCache();
    return withGlobalLoader(() => fetch(input, init));
  }
  return fetch(input, init);
}

function buildUrl(path: string, params?: RequestOptions["params"]): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const base = API_BASE_URL.startsWith("http")
    ? API_BASE_URL
    : typeof window !== "undefined"
    ? `${window.location.origin}${API_BASE_URL}`
    : `http://localhost:3000${API_BASE_URL}`;

  const url = new URL(`${base}${normalizedPath}`);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, params, headers, skipLoader, skipCache, ...rest } = options;
  const method = (rest.method ?? "GET").toUpperCase();
  const isGet = method === "GET";
  const url = buildUrl(path, params);

  if (isGet && !skipCache && typeof window !== "undefined") {
    const cached = getResponseCache.get(url);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
    const pending = inFlightGets.get(url);
    if (pending) {
      return (await pending) as T;
    }
  } else if (!isGet) {
    invalidateApiCache();
  }

  const execute = async (): Promise<T> => {
    const response = await fetch(url, {
      ...rest,
      cache: "no-store",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      let errorPayload: unknown;
      let errorMessage = `API request failed (${response.status})`;
      let errorCode: string | undefined;
      let requestId: string | undefined;

      try {
        const json = (await response.json()) as {
          success?: false;
          error?: { code?: string; message?: string; details?: unknown };
          requestId?: string;
        };
        errorPayload = json;
        if (json?.error?.message) errorMessage = json.error.message;
        errorCode = json?.error?.code;
        requestId = json?.requestId;
      } catch {
        errorPayload = await response.text();
      }

      throw new ApiError(errorMessage, response.status, errorPayload, errorCode, requestId);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const json = (await response.json()) as unknown;
    const result =
      json &&
      typeof json === "object" &&
      "success" in json &&
      (json as { success: boolean }).success === true &&
      "data" in json
        ? (json as { data: T }).data
        : (json as T);

    if (isGet && !skipCache && typeof window !== "undefined") {
      getResponseCache.set(url, {
        data: result,
        expiresAt: Date.now() + GET_CACHE_TTL_MS,
      });
    }

    return result;
  };

  // Show blocking global loader for mutations (POST/PATCH/PUT/DELETE) unless skipped;
  // keep background GET fetches non-blocking and deduplicated.
  const shouldShowLoader = !skipLoader && !isGet;

  const promise = (shouldShowLoader ? withGlobalLoader(execute) : execute()).finally(
    () => {
      if (isGet) {
        inFlightGets.delete(url);
      }
    }
  );

  if (isGet && !skipCache && typeof window !== "undefined") {
    inFlightGets.set(url, promise);
  }

  return promise;
}
