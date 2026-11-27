import { Elysia } from 'elysia';
import { UnauthorizedError } from './auth.js';
import { describeValidation } from './validation-message.js';
import { RateLimitError } from './rate-limit.js';
import { requestIdOf } from './request-id.js';
import { buildReport, reportError } from './report-error.js';

export const errorHandler = new Elysia()
    .onError({ as: 'global' }, ({ error, code, set, request }) => {
        const message = error instanceof Error ? error.message : String(error);

        // Error bodies carry no personal data, but a cached 401 would keep the
        // client stuck; mark every error response uncacheable.
        set.headers['cache-control'] = 'no-store';

        if (error instanceof RateLimitError) {
            set.status = 429;
            // Tell the client when it may try again; without it a caller can only guess.
            set.headers['retry-after'] = String(error.retryAfter);
            return { error: message, code: 'rate_limited', retryAfter: error.retryAfter };
        }
        if (error instanceof UnauthorizedError) {
            set.status = 401;
            return { error: message, code: 'unauthorized' };
        }
        if (code === 'VALIDATION') {
            console.warn(`[validation] ${message}`);
            set.status = 400;
            return { error: describeValidation(message), code: 'invalid_value' };
        }
        if (code === 'NOT_FOUND') {
            set.status = 404;
            return { error: message === 'NOT_FOUND' ? 'Not found' : message, code: 'not_found' };
        }

        // Anything else is unexpected: report the detail, never leak it to the
        // client. The request id goes back so a user can quote it in a report.
        const requestId = requestIdOf(request);
        reportError(
            buildReport({
                code: String(code),
                message,
                requestId,
                route: new URL(request.url).pathname,
            })
        );
        set.status = 500;
        return { error: 'Internal server error', code: 'internal', requestId };
    });
