import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { AppError, ValidationError } from "./errors";

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages?: number;
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  meta?: PaginationMeta | Record<string, unknown>;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  requestId: string;
}

export function ok<T>(
  data: T,
  meta?: PaginationMeta | Record<string, unknown>,
  status = 200
): NextResponse<ApiSuccessEnvelope<T>> {
  const payload: ApiSuccessEnvelope<T> = meta
    ? { success: true, data, meta }
    : { success: true, data };
  return NextResponse.json(payload, { status });
}

export function created<T>(
  data: T,
  meta?: Record<string, unknown>
): NextResponse<ApiSuccessEnvelope<T>> {
  return ok(data, meta, 201);
}

export function accepted<T>(
  data: T,
  meta?: Record<string, unknown>
): NextResponse<ApiSuccessEnvelope<T>> {
  return ok(data, meta, 202);
}

export function noContent(): NextResponse {
  return new NextResponse(null, { status: 204 });
}

export function fail(
  error: unknown,
  requestId: string
): NextResponse<ApiErrorEnvelope> {
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
        requestId,
      },
      { status: error.statusCode }
    );
  }

  if (error instanceof ZodError) {
    const details = error.issues.map((issue) => ({
      field: issue.path.join(".") || "body",
      message: issue.message,
    }));
    const validationErr = new ValidationError("Please check the submitted fields", details);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: validationErr.code,
          message: validationErr.message,
          details,
        },
        requestId,
      },
      { status: 400 }
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      const target = Array.isArray(error.meta?.target)
        ? error.meta.target.join(", ")
        : "unique field";
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "CONFLICT",
            message: `Duplicate value for ${target}`,
          },
          requestId,
        },
        { status: 409 }
      );
    }
    if (error.code === "P2025") {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "NOT_FOUND",
            message: "Requested record was not found",
          },
          requestId,
        },
        { status: 404 }
      );
    }
    if (error.code === "P2003") {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "FOREIGN_KEY_VIOLATION",
            message: "Referenced related record does not exist or cannot be removed",
          },
          requestId,
        },
        { status: 422 }
      );
    }
  }

  if (error instanceof Prisma.PrismaClientInitializationError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "DATABASE_UNAVAILABLE",
          message:
            "Database is not reachable on localhost:5432. Please start PostgreSQL / Docker Desktop and try again.",
        },
        requestId,
      },
      { status: 503 }
    );
  }

  console.error(`[API_ERROR] requestId=${requestId}`, error);
  return NextResponse.json(
    {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected server error occurred",
      },
      requestId,
    },
    { status: 500 }
  );
}

export async function parseJsonBody<T>(
  request: NextRequest,
  schema: { parse: (input: unknown) => T }
): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ValidationError("Invalid JSON request body");
  }
  return schema.parse(raw);
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") ?? "unknown";
}

export function withApiHandler<TContext = unknown>(
  handler: (
    request: NextRequest,
    context: TContext,
    requestId: string
  ) => Promise<NextResponse>
) {
  return async (request: NextRequest, context: TContext): Promise<NextResponse> => {
    const requestId = request.headers.get("x-request-id") || crypto.randomUUID();
    try {
      const response = await handler(request, context, requestId);
      response.headers.set("x-request-id", requestId);
      return response;
    } catch (error) {
      const errResp = fail(error, requestId);
      errResp.headers.set("x-request-id", requestId);
      return errResp;
    }
  };
}
