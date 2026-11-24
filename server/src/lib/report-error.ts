/**
 * Error reporting.
 *
 * One place decides what an error report contains and where it goes. The report
 * is deliberately narrow: code, a truncated message, the route, and the request
 * id. It never carries a body, a header, a token or an entry.
 *
 * Destination: the log always; plus `ERROR_WEBHOOK_URL` when set, which is how a
 * Sentry-compatible endpoint or an internal collector gets wired in without
 * changing code.
 */

export type ErrorReport = {
  code: string;
  message: string;
  requestId: string;
  route: string;
  at: string;
};

const MAX_MESSAGE = 200;

export function buildReport(input: {
  code: string;
  message: string;
  requestId: string;
  route: string;
}): ErrorReport {
  return {
    code: input.code,
    message: input.message.slice(0, MAX_MESSAGE),
    requestId: input.requestId,
    route: input.route,
    at: new Date().toISOString(),
  };
}

export function reportError(report: ErrorReport): void {
  const line = JSON.stringify(report);
  console.error(line);

  const url = process.env.ERROR_WEBHOOK_URL;
  if (!url) return;

  // Fire and forget: a reporting failure must never delay or break the response.
  void fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: line,
    signal: AbortSignal.timeout(3000),
  }).catch(() => {
    /* the log line above is the fallback */
  });
}
