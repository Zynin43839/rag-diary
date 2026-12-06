/**
 * The export is the user's copy of everything we hold about them.
 *
 * It used to carry only id, content, tag and created_at, so a user who exported
 * their diary lost every recorded feeling while the app kept painting from them.
 * The list below is the contract: all personal columns, and never the vector or
 * the owner id.
 */
import { expect, test } from "bun:test";
import { EXPORT_COLUMNS } from "../src/modules/data/data";

const columns = EXPORT_COLUMNS.split(",").map((c) => c.trim());

test("the export carries the recorded mood", () => {
  expect(columns).toContain("mood");
  expect(columns).toContain("mood_intensity");
  expect(columns).toContain("mood_mix");
});

test("the export carries the writing itself", () => {
  for (const column of ["id", "content", "tag", "created_at"]) {
    expect(columns).toContain(column);
  }
});

test("the export never leaks the vector or the owner id", () => {
  expect(columns).not.toContain("embedding");
  expect(columns).not.toContain("user_id");
});
