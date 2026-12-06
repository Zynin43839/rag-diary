/**
 * Current consent state from the append-only log.
 *
 * Kept separate from the route module so the rule can be tested without a
 * database: the newest row wins, an empty log means no consent.
 */
export type ConsentRow = {
    action: 'granted' | 'withdrawn';
    policy_version: string;
    created_at: string;
};

export type ConsentState = {
    granted: boolean;
    decidedAt: string | null;
    policyVersion: string | null;
};

export function consentFromRows(rows: ConsentRow[] | null | undefined): ConsentState {
    const latest = (rows ?? [])[0];
    if (!latest) return { granted: false, decidedAt: null, policyVersion: null };
    return {
        granted: latest.action === 'granted',
        decidedAt: latest.created_at,
        policyVersion: latest.policy_version,
    };
}
