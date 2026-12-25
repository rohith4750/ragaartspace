import { NextResponse } from 'next/server';

/** A problem we want the person making the request to read. */
export class UserError extends Error {
  constructor(
    message: string,
    readonly status = 400,
    /** Extra fields for the page to act on. */
    readonly details: Record<string, unknown> = {}
  ) {
    super(message);
  }
}

/** Turns an error into a response. Unexpected errors are logged, never shown. */
export function errorResponse(error: unknown, fallback: string) {
  if (error instanceof UserError) {
    return NextResponse.json({ error: error.message, ...error.details }, { status: error.status });
  }
  console.error(fallback, error);
  return NextResponse.json({ error: fallback }, { status: 500 });
}
