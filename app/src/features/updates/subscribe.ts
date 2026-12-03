import { UPDATES_SIGNUP_FORM_URL } from '@/lib/site';

export const isUpdatesSignupConfigured = () => UPDATES_SIGNUP_FORM_URL.length > 0;

/**
 * Adds an email to the updates list through the EmailOctopus inline form.
 *
 * The form endpoint doesn't send CORS headers, so this posts in no-cors mode, like the embedded form
 * would. The response is opaque: a completed request counts as success, a network failure as an error.
 * EmailOctopus sends its own confirmation email when double opt-in is on for the list.
 */
export async function subscribeToUpdates(email: string): Promise<void> {
  if (!isUpdatesSignupConfigured()) throw new Error('Updates signup is not set up yet.');
  const body = new URLSearchParams({ field_0: email.trim() });
  await fetch(UPDATES_SIGNUP_FORM_URL.replace(/\.js$/, ''), {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
}
