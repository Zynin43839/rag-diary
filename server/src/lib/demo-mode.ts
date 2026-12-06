/**
 * Demo mode.
 *
 * The public deployment runs on the AI provider's free tier, whose terms allow the
 * submitted content to be used for product improvement and read by human reviewers,
 * and ask customers not to submit personal information. Visitors can write in the
 * shared demo account, so only the seeded sample entries may reach the provider.
 *
 * Default is on. A deployment with billing sets DEMO_SAMPLE_ONLY=false to send the
 * signed-in user's own entries, and must update the consent text at the same time.
 */
export const DEMO_SAMPLE_ONLY = process.env.DEMO_SAMPLE_ONLY !== 'false';

/** Prompt-based image generation needs a paid plan (the free tier allows none). */
export const AI_IMAGES_ENABLED = process.env.AI_IMAGES_ENABLED === 'true';
