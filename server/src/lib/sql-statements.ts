/**
 * Split a migration file into statements that can be sent one by one.
 *
 * Semicolons inside dollar-quoted function bodies, strings and line comments do
 * not end a statement. Top-level BEGIN/COMMIT/ROLLBACK are dropped, because the
 * caller owns the transaction: one old migration wraps itself, and letting those
 * through would commit the caller's transaction early.
 */
export function splitStatements(text: string): string[] {
    const out: string[] = [];
    let current = '';
    let inDollar = false;
    let inSingle = false;
    let inDouble = false;
    let inLineComment = false;

    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        const next = text[i + 1];

        if (inLineComment) {
            current += ch;
            if (ch === '\n') inLineComment = false;
            continue;
        }
        if (!inDollar && !inSingle && !inDouble && ch === '-' && next === '-') {
            inLineComment = true;
            current += ch;
            continue;
        }
        if (!inSingle && !inDouble && ch === '$' && next === '$') {
            inDollar = !inDollar;
            current += '$$';
            i++;
            continue;
        }
        if (!inDollar && ch === "'" && !inDouble) inSingle = !inSingle;
        if (!inDollar && ch === '"' && !inSingle) inDouble = !inDouble;

        if (ch === ';' && !inDollar && !inSingle && !inDouble) {
            const statement = current.trim();
            if (statement) out.push(statement);
            current = '';
            continue;
        }
        current += ch;
    }
    const tail = current.trim();
    if (tail) out.push(tail);

    const control = /^(?:begin|commit|rollback)\b[^;]*$/i;
    return out.filter((statement) => !control.test(statement.replace(/\s+/g, ' ').trim()));
}
