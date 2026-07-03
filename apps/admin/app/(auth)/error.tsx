"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): JSX.Element {
  useEffect(() => {
    // eslint-disable-next-line no-console -- surface errors caught by this boundary for debugging
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] w-full flex-col items-center justify-center gap-6 bg-background px-4 py-16 text-center text-foreground">
      <div className="flex flex-col items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Something went wrong
        </h1>
        <p className="max-w-md text-sm text-muted-foreground md:text-base">
          {error.message || "An unexpected error occurred. Please try again."}
        </p>
        {error.digest ? (
          <p className="text-xs text-muted-foreground/70">
            Error ID: {error.digest}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => {
          reset();
        }}
        className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50"
      >
        Try again
      </button>
    </div>
  );
}
