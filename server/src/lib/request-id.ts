/**
 * Request correlation.
 *
 * Every response carries `x-request-id`, and every log line about that request
 * carries the same value, so one user report can be followed across log lines.
 * The id comes from the caller when it looks sane, otherwise it is generated.
 */

const ids = new WeakMap<Request, string>();

const MAX_INCOMING = 64;
const SAFE = /^[A-Za-z0-9._:-]+$/;

export function attachRequestId(request: Request, set: { headers: Record<string, string> }): string {
  const incoming = request.headers.get("x-request-id");
  const id =
    incoming && incoming.length <= MAX_INCOMING && SAFE.test(incoming)
      ? incoming
      : crypto.randomUUID();
  ids.set(request, id);
  set.headers["x-request-id"] = id;
  return id;
}

export function requestIdOf(request: Request): string {
  return ids.get(request) ?? "unknown";
}
