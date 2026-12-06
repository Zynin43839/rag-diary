/**
 * The rule the composer depends on: an entry that was saved without a vector
 * must say so, so the client can tell the writer that semantic search cannot see
 * it yet. Both causes (no consent, provider failure) produce the same answer.
 */
import { describe, expect, test } from "bun:test";
import { embedForEntry } from "../src/lib/index-entry";

describe("embedForEntry", () => {
  test("does not call the provider without consent", async () => {
    let calls = 0;
    const result = await embedForEntry("today was quiet", false, async () => {
      calls += 1;
      return [0.1, 0.2];
    });
    expect(calls).toBe(0);
    expect(result.embedding).toBeNull();
    expect(result.indexed).toBe(false);
  });

  test("keeps the vector when the provider answers", async () => {
    const result = await embedForEntry("today was quiet", true, async () => [0.1, 0.2]);
    expect(result.embedding).toEqual([0.1, 0.2]);
    expect(result.indexed).toBe(true);
  });

  test("reports a missing index instead of throwing when the provider fails", async () => {
    const result = await embedForEntry("today was quiet", true, async () => {
      throw new Error("provider said no");
    });
    expect(result.embedding).toBeNull();
    expect(result.indexed).toBe(false);
  });

  test("the provider is not called at all, not called and discarded", async () => {
    // A guard against "call it then throw the result away", which would still
    // send private text out without consent.
    const seen: string[] = [];
    await embedForEntry("private words", false, async (text) => {
      seen.push(text);
      return [1];
    });
    expect(seen).toEqual([]);
  });
});
