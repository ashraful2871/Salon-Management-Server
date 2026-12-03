/**
 * Every email template, filled with sample data (`emailSamples.ts`): written
 * to files to check in a browser, or sent to a real inbox to check in Gmail,
 * Apple Mail or Outlook, light and dark.
 *
 *   npm run preview:emails                              # -> email-previews/*.html (+ .txt)
 *   npm run preview:emails -- out-dir                   # -> out-dir/
 *   npm run preview:emails -- --to you@gmail.com        # send every one to that inbox
 *   npm run preview:emails -- --to you@gmail.com --only otp,booking
 *   npm run preview:emails -- --list                    # names, for --only
 *
 * --site https://your-domain  takes the logo and every link from that site
 *   instead of FRONTEND_URL / EMAIL_LOGO_URL. Needed when sending from a
 *   computer whose FRONTEND_URL is localhost: an inbox cannot load a logo
 *   from localhost.
 * --only a,b  keeps the samples whose name or group contains a or b.
 *
 * Nothing touches the database. Sending uses the provider in .env (Resend or
 * SMTP), one email every 0.6 s to stay inside Resend's rate limit.
 */
import fs from "fs";
import path from "path";
import config from "../config";
import { getEmailProviderName, sendEmail } from "../app/utils/emailSender";
import { htmlToText } from "../app/utils/email/layout";
import { buildEmailSamples } from "./emailSamples";

const VALUE_FLAGS = ["--to", "--only", "--site"];
const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const positional = args.filter((a, i) => !a.startsWith("--") && !VALUE_FLAGS.includes(args[i - 1]));

const isLocal = (url: string) => {
  try {
    const host = new URL(url).hostname;
    return ["localhost", "127.0.0.1", "0.0.0.0", "::1", "[::1]"].includes(host) || host.endsWith(".local");
  } catch {
    return true;
  }
};

const main = async () => {
  const site = flag("site");
  if (site) {
    const base = site.replace(/\/+$/, "");
    config.frontend_url = base;
    config.email.logoUrl = `${base}/email/stylio-logo.png`;
    config.email.logoDarkUrl = `${base}/email/stylio-logo-dark.png`;
  }

  let samples = buildEmailSamples();

  if (args.includes("--list")) {
    for (const s of samples) console.log(`${s.group.padEnd(13)} ${s.name}`);
    return;
  }

  const only = flag("only")
    ?.split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (only?.length) {
    samples = samples.filter((s) => only.some((t) => s.name.includes(t) || s.group.toLowerCase().includes(t)));
    if (!samples.length) {
      console.error(`No template matches --only ${only.join(",")}. Run with --list to see the names.`);
      process.exit(1);
    }
  }

  const to = flag("to");

  if (!to) {
    const outDir = path.resolve(positional[0] || "email-previews");
    fs.mkdirSync(outDir, { recursive: true });
    for (const s of samples) {
      fs.writeFileSync(path.join(outDir, `${s.name}.html`), s.html);
      fs.writeFileSync(path.join(outDir, `${s.name}.txt`), `Subject: ${s.subject}\n\n${htmlToText(s.html)}`);
    }
    console.log(`Wrote ${samples.length} previews to ${outDir}`);
    return;
  }

  if (!to.includes("@")) {
    console.error("Usage: npm run preview:emails -- --to you@example.com");
    process.exit(1);
  }

  if (isLocal(config.email.logoUrl)) {
    console.error(`The logo address is ${config.email.logoUrl}.`);
    console.error("An inbox can't load a logo from this computer. Take it from the live site:");
    console.error(`  npm run preview:emails -- --to ${to} --site https://your-domain`);
    process.exit(1);
  }

  console.log(`provider : ${getEmailProviderName()}`);
  console.log(`from     : ${config.email.from}`);
  console.log(`to       : ${to}`);
  console.log(`logo     : ${config.email.logoUrl}`);
  console.log(`dark logo: ${config.email.logoDarkUrl}`);
  console.log(`emails   : ${samples.length}`);
  console.log("");

  const failed: string[] = [];
  for (const [i, s] of samples.entries()) {
    const n = `[${String(i + 1).padStart(2)}/${samples.length}]`;
    const result = await sendEmail(to, s.subject, s.html);
    if (result.ok) {
      console.log(`${n} sent    ${s.name}`);
    } else {
      failed.push(s.name);
      console.log(`${n} FAILED  ${s.name}: ${result.error}`);
      // A wrong key or a missing provider fails the same way every time.
      if (result.provider === "none") break;
    }
    if (i < samples.length - 1) await new Promise((r) => setTimeout(r, 600));
  }

  console.log("");
  if (!failed.length) {
    console.log(`Done: ${samples.length} emails sent to ${to}. Some may land in Promotions or Spam.`);
    return;
  }
  console.error(`${failed.length} failed: ${failed.join(", ")}`);
  console.error(`Retry them with: npm run preview:emails -- --to ${to} --only ${failed.join(",")}`);
  process.exit(1);
};

void main();
