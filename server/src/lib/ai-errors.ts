/**
 * Maps an image-provider failure to the HTTP status and body the client relies
 * on. A 429 from the provider means the plan has no image quota, which is a
 * "feature unavailable" case rather than a generic upstream failure.
 */
export type ImageFailure = {
    status: 503 | 502;
    body: { error: string; code: 'image_unavailable' | 'image_provider_error' };
};

export function imageFailure(providerStatus: number, detail: string): ImageFailure {
    if (providerStatus === 429) {
        return {
            status: 503,
            body: {
                error: 'Image generation is not available on the current AI plan',
                code: 'image_unavailable',
            },
        };
    }

    return {
        status: 502,
        body: {
            error: `Image provider failed: ${detail}`,
            code: 'image_provider_error',
        },
    };
}

/**
 * Does this failure come from the AI provider, or from our own code?
 *
 * The distinction matters at the HTTP boundary: a dead provider is "try again later"
 * (503 with `ai_unavailable`), while our own bug must stay a 500 so it is not
 * disguised as an outage. The provider speaks through several layers - the AI SDK,
 * Gemini's OpenAI-compatible endpoint, and an AbortSignal timeout - so the decision is
 * made from the name and the message.
 */
const PROVIDER_HINTS = [
    'embedding provider failed',
    'api key',
    'quota',
    'rate limit',
    'resource_exhausted',
    'unavailable',
    'fetch failed',
    'timed out',
    'timeout',
    'aborted',
    'no output generated',
];

/** The status may sit on the error or on anything in its `cause` chain. */
function statusInChain(error: unknown): number | null {
    let current: unknown = error;
    for (let depth = 0; current && depth < 5; depth++) {
        const status = (current as { statusCode?: unknown }).statusCode;
        if (typeof status === 'number') return status;
        current = (current as { cause?: unknown }).cause;
    }
    return null;
}

export function isProviderFailure(error: unknown): boolean {
    const name = String((error as { name?: string })?.name ?? '');
    if (name === 'AbortError' || name === 'TimeoutError') return true;
    // Every error the AI SDK raises is named AI_*, including AI_APICallError and
    // AI_NoOutputGeneratedError, so the type is a better signal than the text.
    if (name.startsWith('AI_')) return true;

    const status = statusInChain(error);
    if (status !== null && status >= 400) return true;

    const message = String((error as Error)?.message ?? error ?? '').toLowerCase();
    if (!message) return false;
    if (PROVIDER_HINTS.some((hint) => message.includes(hint))) return true;
    return /\b(400|401|403|429|500|502|503|504)\b/.test(message);
}
