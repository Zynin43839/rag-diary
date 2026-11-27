/**
 * The classification decides whether a user sees "try again later" or the 500 page,
 * so each provider shape is pinned here. The timeout case is the one that shipped
 * broken: a 60 s abort produced a generic 500 until it was recognised.
 */
import { describe, expect, test } from 'bun:test';
import { isProviderFailure } from '../src/lib/ai-errors';

describe('isProviderFailure', () => {
    test('recognises the shapes Gemini and the AI SDK produce', () => {
        expect(isProviderFailure(new Error('Embedding provider failed (400): API key not valid'))).toBe(true);
        expect(isProviderFailure(new Error('429 RESOURCE_EXHAUSTED'))).toBe(true);
        expect(isProviderFailure(new Error('This model is currently experiencing high demand. 503'))).toBe(true);
        expect(isProviderFailure(new Error('fetch failed'))).toBe(true);
    });

    test('recognises an aborted or timed-out call', () => {
        const abort = new Error('This operation was aborted');
        abort.name = 'AbortError';
        expect(isProviderFailure(abort)).toBe(true);
        const timeout = new Error('The operation timed out');
        timeout.name = 'TimeoutError';
        expect(isProviderFailure(timeout)).toBe(true);
    });

    test('recognises the AI SDK error types and a status hidden in the cause chain', () => {
        const empty = new Error('No output generated. Check the stream for errors.');
        empty.name = 'AI_NoOutputGeneratedError';
        expect(isProviderFailure(empty)).toBe(true);

        const wrapped = new Error('Chat failed');
        (wrapped as Error & { cause?: unknown }).cause = { statusCode: 429, message: 'quota' };
        expect(isProviderFailure(wrapped)).toBe(true);
    });

    test('does not disguise our own bugs', () => {
        expect(isProviderFailure(new TypeError("Cannot read properties of undefined (reading 'mood')"))).toBe(false);
        expect(isProviderFailure(new Error('unknown state joy/9'))).toBe(false);
        expect(isProviderFailure(new Error(''))).toBe(false);
    });
});
