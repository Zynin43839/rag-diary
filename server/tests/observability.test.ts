import { describe, expect, it } from "bun:test";
import { attachRequestId, requestIdOf } from "../src/lib/request-id";
import { buildReport } from "../src/lib/report-error";

describe("request id", () => {
  it("generates one when the caller sends none", () => {
    const request = new Request("http://localhost/notes");
    const set = { headers: {} as Record<string, string> };
    const id = attachRequestId(request, set);
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    expect(set.headers["x-request-id"]).toBe(id);
    expect(requestIdOf(request)).toBe(id);
  });

  it("keeps a safe incoming id so a client can correlate", () => {
    const request = new Request("http://localhost/notes", {
      headers: { "x-request-id": "abc-123.retry" },
    });
    const set = { headers: {} as Record<string, string> };
    expect(attachRequestId(request, set)).toBe("abc-123.retry");
  });

  it("rejects an unsafe incoming id instead of echoing it", () => {
    const request = new Request("http://localhost/notes", {
      headers: { "x-request-id": "a b<script>" },
    });
    const set = { headers: {} as Record<string, string> };
    const id = attachRequestId(request, set);
    expect(id).not.toBe("a b<script>");
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("returns unknown for a request it never saw", () => {
    expect(requestIdOf(new Request("http://localhost/other"))).toBe("unknown");
  });
});

describe("error report", () => {
  it("truncates a long message", () => {
    const report = buildReport({
      code: "UNKNOWN",
      message: "x".repeat(500),
      requestId: "id-1",
      route: "/notes",
    });
    expect(report.message.length).toBe(200);
  });

  it("carries code, route and id, and a timestamp", () => {
    const report = buildReport({
      code: "UNKNOWN",
      message: "boom",
      requestId: "id-1",
      route: "/notes",
    });
    expect(report.code).toBe("UNKNOWN");
    expect(report.route).toBe("/notes");
    expect(report.requestId).toBe("id-1");
    expect(Number.isNaN(Date.parse(report.at))).toBe(false);
  });
});
