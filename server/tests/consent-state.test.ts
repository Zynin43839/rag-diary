/**
 * The rule the API relies on: the newest row decides, and no row means no consent.
 * A missing row must never read as consent, or the gate fails open.
 */
import { describe, expect, test } from "bun:test";
import { consentFromRows } from "../src/lib/consent-state";

describe("consentFromRows", () => {
  test("no rows means no consent", () => {
    expect(consentFromRows([])).toEqual({ granted: false, decidedAt: null, policyVersion: null });
    expect(consentFromRows(null)).toEqual({ granted: false, decidedAt: null, policyVersion: null });
  });

  test("the newest grant wins over an older withdrawal", () => {
    const state = consentFromRows([
      { action: "granted", policy_version: "v2", created_at: "2026-12-03T10:00:00Z" },
      { action: "withdrawn", policy_version: "v1", created_at: "2026-11-01T10:00:00Z" },
    ]);
    expect(state.granted).toBe(true);
    expect(state.policyVersion).toBe("v2");
    expect(state.decidedAt).toBe("2026-12-03T10:00:00Z");
  });

  test("the newest withdrawal wins over an older grant", () => {
    const state = consentFromRows([
      { action: "withdrawn", policy_version: "v2", created_at: "2026-12-03T11:00:00Z" },
      { action: "granted", policy_version: "v2", created_at: "2026-12-03T10:00:00Z" },
    ]);
    expect(state.granted).toBe(false);
  });

  test("a malformed action is not consent", () => {
    const state = consentFromRows([
      { action: "granted " as "granted", policy_version: "v2", created_at: "2026-12-03T10:00:00Z" },
    ]);
    expect(state.granted).toBe(false);
  });
});
