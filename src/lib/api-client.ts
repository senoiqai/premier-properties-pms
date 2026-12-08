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
  const { body, params, headers, ...rest } = options;
  const response = await fetch(buildUrl(path, params), {
    ...rest,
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
  if (
    json &&
    typeof json === "object" &&
    "success" in json &&
    (json as { success: boolean }).success === true &&
    "data" in json
  ) {
    return (json as { data: T }).data;
  }

  return json as T;
}
