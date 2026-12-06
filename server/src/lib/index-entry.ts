import { generateEmbedding } from '../modules/ai/rag.js';

/**
 * What a write did to the semantic index.
 *
 * `indexed` is false in two cases that look the same to the writer: the text was
 * never sent because the user has not consented, or the provider refused. Both
 * mean semantic search cannot see the entry yet, so the API says so instead of
 * letting the client assume the vector exists.
 */
export type IndexOutcome = {
    embedding: number[] | null;
    indexed: boolean;
};

/**
 * Build the vector for one entry, with the provider injectable so the rule can
 * be tested without a network call.
 */
export async function embedForEntry(
    content: string,
    allowAi: boolean,
    generate: (text: string) => Promise<number[]> = generateEmbedding
): Promise<IndexOutcome> {
    if (!allowAi) return { embedding: null, indexed: false };
    try {
        const embedding = await generate(content);
        return { embedding, indexed: true };
    } catch (error) {
        console.warn('[notes] embedding skipped:', (error as Error).message?.slice(0, 160));
        return { embedding: null, indexed: false };
    }
}
