/**
 * Two interleaved seeded sequences must not see each other's generator.
 *
 * This is the property behind "the same seed paints the same picture". It used to be
 * a module-level generator swapped in and out, which is only correct while one render
 * runs at a time; two requests in one instance interleaved and each got a mixture of
 * the other's numbers. Measured before the fix: the two parallel sequences differed
 * from their sequential results.
 */
import { expect, test } from "bun:test";
import { rnd, withSeed } from "../src/lib/image/engine";

const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 1));

const drawSeeded = (seed: number): Promise<number[]> =>
  withSeed(seed, async () => {
    const out: number[] = [];
    for (let i = 0; i < 5; i++) {
      out.push(rnd());
      await tick();
    }
    return out;
  });

test("a seeded sequence is unaffected by a concurrent one", async () => {
  const sequential = await drawSeeded(1);
  const [first, other, third] = await Promise.all([drawSeeded(1), drawSeeded(2), drawSeeded(1)]);

  expect(first).toEqual(sequential);
  expect(third).toEqual(sequential);
  expect(other).not.toEqual(sequential);
});

test("a seeded sequence is reproducible when called twice", async () => {
  expect(await drawSeeded(7)).toEqual(await drawSeeded(7));
});
