/**
 * Diagnostic for the deep health probe: runs the same query and prints the
 * error code, never the message payload or any key.
 *
 * Run: bun run scripts/check-health.ts
 */
import { supabase } from "../src/lib/db";

const started = Date.now();
const { error, count } = await supabase
    .from("diary_entries")
    .select("id", { head: true, count: "exact" })
    .limit(1);

console.log("ms:", Date.now() - started);
console.log("count:", count);
if (error) {
    console.log("code:", error.code);
    console.log("hint:", error.hint);
    console.log("message head:", (error.message ?? "").slice(0, 120));
} else {
    console.log("ok: true");
}
