import crypto from "crypto";
import config from "../../../config";
import { EmailMessage, EmailProvider, EmailResult } from "./types";

/**
 * Resend over its HTTPS API.
 *
 * The whole point of this provider is the port: it talks to 443, which every
 * host allows, instead of 587, which Render and most other free tiers drop
 * outbound. That is the difference between a receipt arriving in production and
 * an `ETIMEDOUT` in the logs.
 *
 * It uses `fetch` rather than the Resend SDK on purpose - one less dependency
 * to keep current for a single POST.
 */
const ENDPOINT = "https://api.resend.com/emails";

/** Long enough for a slow API, short enough that nothing hangs a background job. */
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_ATTEMPTS = 3;

/**
 * 429 is Resend's rate limit (the free tier allows 2 requests a second, and a
 * booking can fire several emails at once); 5xx is theirs to fix and ours to
 * wait out. Every other status is a request we got wrong, so retrying it would
 * only fail identically.
 */
const isRetryable = (status: number) => status === 429 || status >= 500;

const backoffMs = (attempt: number) => 400 * 2 ** attempt;

/**
 * Enough of the key to tell two of them apart in a log, never enough to use.
 * Resend's dashboard masks stored keys the same way, so the two can be compared
 * side by side - which is the only way to answer "is the key I pasted into
 * Render the key I am looking at in Resend?" without printing a secret.
 */
export const keyFingerprint = () => {
  const key = config.email.resendApiKey;

  if (!key) return "not set";

  // The hash covers the middle of the key, which the visible ends do not: two
  // keys can share a prefix and a suffix and still differ where it counts.
  // `npm run check:email` prints the same hash, so a laptop and a deploy can be
  // compared byte for byte without either of them printing a secret.
  const hash = crypto.createHash("sha256").update(key).digest("hex").slice(0, 8);

  return `${key.slice(0, 7)}...${key.slice(-4)} (${key.length} chars) #${hash}`;
};

/**
 * 401 and 403 are never about this request - the same key fails the same way
 * forever - so name the next step instead of leaving four words in the log.
 *
 * The two are different problems and the distinction is worth keeping:
 *   401  Resend does not recognise the string at all. Deleted, regenerated, or
 *        never copied in full - a key is shown once, at creation, and the API
 *        Keys list afterwards only shows a masked version of it.
 *   403  The key is real; it is not allowed to send this. Usually EMAIL_FROM is
 *        on a domain verified in a different Resend account than the key's.
 */
const authHint = (status: number) => {
  const context = ` [key ${keyFingerprint()}, from "${config.email.from}"]`;

  if (status === 401) {
    return `${context} - Resend does not recognise this key, so it no longer exists in any account. Create a new one (Resend -> API Keys -> Create API Key), copy it from the creation dialog, verify it with "npm run check:email -- <key>", then set RESEND_API_KEY on the host.`;
  }

  if (status === 403) {
    return `${context} - the key is valid but not permitted to send this. Check that EMAIL_FROM's domain is verified in the same Resend account the key belongs to.`;
  }

  return "";
};

const readError = async (response: Response) => {
  try {
    const body = (await response.json()) as { message?: string; name?: string };
    if (body?.message) return body.message;
    if (body?.name) return body.name;
  } catch {
    // A non-JSON body (a gateway's own error page) is still worth reporting.
  }
  return `HTTP ${response.status}`;
};

export const resendProvider: EmailProvider = {
  name: "resend",

  isConfigured: () => Boolean(config.email.resendApiKey),

  async send({ to, subject, html, text, replyTo }: EmailMessage): Promise<EmailResult> {
    let lastError = "unknown error";

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      try {
        const response = await fetch(ENDPOINT, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${config.email.resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: config.email.from,
            to: [to],
            subject,
            html,
            ...(text ? { text } : {}),
            ...(replyTo ? { reply_to: replyTo } : {}),
          }),
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });

        if (response.ok) {
          const body = (await response.json().catch(() => ({}))) as {
            id?: string;
          };
          return { ok: true, provider: "resend", id: body?.id };
        }

        lastError = `${await readError(response)}${authHint(response.status)}`;

        if (!isRetryable(response.status)) {
          return { ok: false, provider: "resend", error: lastError };
        }
      } catch (error) {
        // A timeout or a dropped connection. Worth another go.
        lastError = error instanceof Error ? error.message : String(error);
      }

      if (attempt < MAX_ATTEMPTS - 1) {
        await new Promise((resolve) => setTimeout(resolve, backoffMs(attempt)));
      }
    }

    return { ok: false, provider: "resend", error: lastError };
  },
};
