import { describe, expect, it } from "bun:test";
import { hashIp } from "../src/lib/rate-limit";

describe("hashIp", () => {
  it("is stable for the same address", () => {
    expect(hashIp("203.0.113.7")).toBe(hashIp("203.0.113.7"));
  });

  it("separates different addresses", () => {
    expect(hashIp("203.0.113.7")).not.toBe(hashIp("203.0.113.8"));
  });

  it("produces a fixed-width hex bucket name", () => {
    expect(hashIp("::1")).toMatch(/^[0-9a-f]{32}$/);
    expect(hashIp("a".repeat(200))).toMatch(/^[0-9a-f]{32}$/);
  });

  it("does not leak the address", () => {
    expect(hashIp("203.0.113.7")).not.toContain("203");
  });

  it("spreads a small sample without collisions", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) seen.add(hashIp(`198.51.100.${i}`));
    expect(seen.size).toBe(200);
  });
});
