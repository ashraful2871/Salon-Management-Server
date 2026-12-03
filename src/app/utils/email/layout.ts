import config from "../../../config";
import { SITE_NAME } from "../brand";

/**
 * The email design system: one layout and a few blocks every template in
 * `emailTemplates.ts` is built from.
 *
 * The look follows the transactional mail of large consumer services: a white
 * page, the logo top-left, one left-aligned column of text, hairline rules
 * instead of boxes, a single solid button, and a plain footer with the
 * company's details. Colour is kept for the button and links.
 *
 * Email HTML is not web HTML. Gmail, Outlook and Yahoo drop flexbox, grid,
 * CSS variables and much of a <style> block, so everything here is nested
 * tables with inline styles; the <style> blocks only carry what is safe to
 * lose (mobile padding and stacking, dark mode). Outlook desktop ignores
 * border-radius.
 *
 * Dark mode. The mail declares `color-scheme: light dark`, and every coloured
 * element carries a `dm-*` class that the dark styles below re-colour:
 *  - Apple Mail (iPhone, iPad, Mac), Outlook for Mac/iOS/Android and other
 *    clients that support `prefers-color-scheme` show our own dark design,
 *    with the white logo (`config.email.logoDarkUrl`) swapped in.
 *  - Outlook.com and the new Outlook darken mail themselves and mark it with
 *    `data-ogsc` / `data-ogsb`; the same palette is applied through those.
 *  - Gmail (web, Android, iOS) supports no dark-mode CSS at all. Its apps
 *    recolour the mail on their own and Gmail on the web leaves it light. So
 *    the light design has to survive that: the light logo is transparent with
 *    a thin white edge around the black letters, invisible on white and what
 *    keeps "Stylio" readable on Gmail's dark grey.
 * Each kind of rule sits in its own <style> block, so a client that throws
 * out one block it doesn't understand keeps the rest.
 *
 * Blocks take HTML. Escape anything a person typed (names, notes, reasons)
 * with `escapeHtml` before it goes in; labels passed as plain strings are
 * escaped here.
 */

/**
 * The website's tokens (`globals.css`, oklch) as hex, because mail clients do
 * not understand oklch. Keep them in step if the site's palette changes.
 */
export const EMAIL_COLORS = {
  page: "#ffffff",
  text: "#1d1a14", // --foreground
  body: "#3d3a32",
  muted: "#6b675e", // --muted-foreground, a step lighter for small print
  rule: "#e8e6df", // --border
  panel: "#f6f5f1", // --surface-subtle
  primary: "#976700", // --primary (AA with white text)
  primaryHover: "#855a00",
  success: "#036639",
  warning: "#814d00",
  danger: "#b7191c",
  info: "#1a609e",
} as const;

/**
 * The same roles for dark mode: a warm near-black page (the site's charcoal,
 * darker) and text that keeps AA contrast on it. The brand gold is lifted so
 * links stay readable; the button keeps the site's gold.
 */
export const EMAIL_DARK_COLORS = {
  page: "#161512",
  text: "#f3f1eb",
  body: "#d9d5cc",
  muted: "#a6a196",
  rule: "#38352f",
  ruleStrong: "#77726a",
  panel: "#23211d",
  link: "#e6b04a",
  secondaryBorder: "#4d4942",
} as const;

const C = EMAIL_COLORS;
const D = EMAIL_DARK_COLORS;

export type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info";
const TONES: Tone[] = ["neutral", "brand", "success", "warning", "danger", "info"];

/** Notice backgrounds: a faint tint, never a coloured border. */
const PANEL: Record<Tone, string> = {
  neutral: C.panel,
  brand: "#fbf6ea",
  success: "#eff8f2",
  warning: "#fdf6e3",
  danger: "#fdf1f0",
  info: "#f1f6fb",
};

const TONE_TEXT: Record<Tone, string> = {
  neutral: C.text,
  brand: C.primaryHover,
  success: C.success,
  warning: C.warning,
  danger: C.danger,
  info: C.info,
};

const DARK_PANEL: Record<Tone, string> = {
  neutral: D.panel,
  brand: "#2b2416",
  success: "#14281d",
  warning: "#2c2414",
  danger: "#321b19",
  info: "#16222e",
};

const DARK_TONE_TEXT: Record<Tone, string> = {
  neutral: D.text,
  brand: D.link,
  success: "#6cd29b",
  warning: "#f0b552",
  danger: "#ff8f86",
  info: "#86bbef",
};

// The system font of each device: what Apple, Google and most large senders use.
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Helvetica,Arial,sans-serif";
const FONT_MONO = "'SFMono-Regular',Menlo,Consolas,'Liberation Mono','Courier New',monospace";

/** For anything a person typed. It lands in someone else's inbox, so it must not add links or markup. */
export const escapeHtml = (value: string) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** Escaped, with line breaks kept: for multi-line text such as a reply or a note. */
export const escapeMultiline = (value: string) => escapeHtml(value).replace(/\r?\n/g, "<br>");

const siteUrl = () => config.frontend_url.replace(/\/+$/, "");

/** An absolute link into the website. */
export const siteLink = (path = "/") => `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;

const siteHost = () => {
  try {
    return new URL(siteUrl()).host.replace(/^www\./, "");
  } catch {
    return siteUrl();
  }
};

/* ---------------------------------------------------------------- blocks */

/** A body paragraph. `html` is trusted. */
export const paragraph = (html: string, opts: { muted?: boolean; small?: boolean; align?: "left" | "center" } = {}) =>
  `<p class="${opts.muted ? "dm-muted" : "dm-body"}" style="margin:0 0 16px;font-family:${FONT};font-size:${
    opts.small ? "14px" : "16px"
  };line-height:${opts.small ? "22px" : "26px"};color:${opts.muted ? C.muted : C.body};${
    opts.align === "center" ? "text-align:center;" : ""
  }">${html}</p>`;

/** The grey line under the heading: a date, a time, an amount. `html` is trusted. */
export const lead = (html: string) =>
  `<p class="dm-muted" style="margin:-8px 0 24px;font-family:${FONT};font-size:17px;line-height:26px;color:${C.muted};">${html}</p>`;

/** "Hi Rahim," - the name is escaped. */
export const greeting = (name: string | null | undefined) =>
  paragraph(`Hi ${escapeHtml(name?.trim() || "there")},`);

/** Bold text inside a paragraph. `html` is trusted. */
export const strong = (html: string) =>
  `<strong class="dm-text" style="color:${C.text};font-weight:600;">${html}</strong>`;

/** An inline link in the brand colour. Both arguments are escaped. */
export const textLink = (href: string, label: string) =>
  `<a href="${escapeHtml(href)}" target="_blank" class="dm-link" style="color:${C.primary};text-decoration:underline;">${escapeHtml(
    label,
  )}</a>`;

/**
 * The call to action. The colour sits on the table cell, so Outlook fills the
 * whole button even where it ignores the link's padding. The gold button reads
 * on both the light and the dark page, so only the secondary one changes.
 */
export const button = (href: string, label: string, opts: { variant?: "primary" | "secondary" } = {}) => {
  const primary = opts.variant !== "secondary";
  const bg = primary ? C.primary : C.page;
  const fg = primary ? "#ffffff" : C.text;
  const border = primary ? C.primary : "#cfccc2";
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 28px;">
  <tr>
    <td align="center" bgcolor="${bg}"${primary ? "" : ' class="dm-btn2"'} style="border-radius:6px;background-color:${bg};border:1px solid ${border};">
      <a href="${escapeHtml(href)}" target="_blank"${
        primary ? "" : ' class="dm-text"'
      } style="display:inline-block;padding:13px 24px;font-family:${FONT};font-size:16px;line-height:20px;font-weight:600;color:${fg};text-decoration:none;border-radius:6px;">${escapeHtml(
        label,
      )}</a>
    </td>
  </tr>
</table>`;
};

/** Under a button: the raw link, for clients that block buttons. */
export const fallbackLink = (url: string) =>
  paragraph(
    `If the button doesn't work, copy this link into your browser:<br><a href="${escapeHtml(
      url,
    )}" target="_blank" class="dm-link" style="color:${C.primary};text-decoration:underline;word-break:break-all;">${escapeHtml(
      url,
    )}</a>`,
    { muted: true, small: true },
  );

/** A section heading inside the body. */
export const subheading = (text: string) =>
  `<h2 class="dm-text" style="margin:12px 0 4px;font-family:${FONT};font-size:18px;line-height:26px;font-weight:700;color:${C.text};">${escapeHtml(
    text,
  )}</h2>`;

export type DetailRow = [label: string, valueHtml: string, opts?: { mono?: boolean; strong?: boolean }];

/**
 * Label / value rows between hairlines - booking details, receipt lines.
 * Rows with an empty value are left out. Labels are escaped; values are
 * trusted HTML (escape what a person typed).
 */
export const detailsTable = (rows: DetailRow[], opts: { title?: string } = {}) => {
  const shown = rows.filter(([, value]) => value !== "" && value != null);
  if (!shown.length) return "";
  const cells = shown
    .map(
      ([label, value, o]) => `<tr>
      <td valign="top" class="dm-rule dm-muted" style="padding:13px 16px 13px 0;border-bottom:1px solid ${C.rule};font-family:${FONT};font-size:15px;line-height:22px;color:${C.muted};">${escapeHtml(
        label,
      )}</td>
      <td valign="top" align="right" class="dm-rule dm-text" style="padding:13px 0;border-bottom:1px solid ${C.rule};font-family:${
        o?.mono ? FONT_MONO : FONT
      };font-size:15px;line-height:22px;color:${C.text};font-weight:${o?.strong ? 700 : 400};text-align:right;word-break:break-word;">${value}</td>
    </tr>`,
    )
    .join("");
  return `${opts.title ? subheading(opts.title) : ""}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="dm-rule" style="margin:${
    opts.title ? "4px" : "0"
  } 0 28px;border-top:1px solid ${C.rule};">
    ${cells}
  </table>`;
};

/**
 * A table with a header row, for reports (the owner's daily digest). Column
 * labels are escaped; cells are trusted HTML.
 */
export const dataTable = (columns: Array<{ label: string; align?: "left" | "right" }>, rows: string[][]) => {
  const head = columns
    .map(
      (c) =>
        `<th align="${c.align ?? "left"}" class="dm-rule-strong dm-muted" style="padding:0 0 10px;border-bottom:1px solid ${C.text};font-family:${FONT};font-size:13px;line-height:18px;font-weight:600;color:${C.muted};text-align:${
          c.align ?? "left"
        };">${escapeHtml(c.label)}</th>`,
    )
    .join("");
  const body = rows
    .map(
      (r) =>
        `<tr>${r
          .map(
            (cell, j) =>
              `<td align="${columns[j]?.align ?? "left"}" class="dm-rule dm-text" style="padding:12px 0;border-bottom:1px solid ${C.rule};font-family:${FONT};font-size:15px;line-height:22px;color:${C.text};text-align:${
                columns[j]?.align ?? "left"
              };">${cell}</td>`,
          )
          .join("")}</tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 28px;">
  <tr>${head}</tr>
  ${body}
</table>`;
};

/** A quiet notice on a faint panel: policies, warnings, security notes. `html` is trusted. */
export const callout = (html: string, tone: Tone = "neutral", title?: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">
  <tr>
    <td class="dm-panel-${tone} dm-body" style="padding:16px 20px;background-color:${PANEL[tone]};border-radius:6px;font-family:${FONT};font-size:15px;line-height:23px;color:${C.body};">
      ${
        title
          ? `<div class="dm-tone-${tone}" style="margin:0 0 4px;font-weight:600;color:${TONE_TEXT[tone]};">${escapeHtml(title)}</div>`
          : ""
      }${html}
    </td>
  </tr>
</table>`;

/** A status word in its colour, e.g. "Paid" in a receipt row. */
export const badge = (text: string, tone: Tone = "neutral") =>
  `<span class="dm-tone-${tone}" style="font-family:${FONT};font-weight:600;color:${TONE_TEXT[tone]};">${escapeHtml(text)}</span>`;

const SELECT_ALL = "-webkit-user-select:all;-moz-user-select:all;-ms-user-select:all;user-select:all;";

/**
 * A code to type or read out (verification code, start code, booking token).
 * The code is one unbroken run of characters with `user-select: all`, so one
 * tap or double-click selects all of it, and Gmail and Apple Mail can offer
 * their own "Copy code" / AutoFill for it. All arguments are escaped.
 */
export const codeCard = (opts: { code: string; label?: string; note?: string; size?: "lg" | "md" }) => {
  const size = opts.size === "md" ? 26 : 34;
  const spacing = opts.size === "md" ? 3 : 6;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 24px;">
  <tr>
    <td align="center" class="dm-panel" style="padding:24px 16px;background-color:${C.panel};border-radius:6px;">
      ${
        opts.label
          ? `<div class="dm-muted" style="margin:0 0 6px;font-family:${FONT};font-size:14px;line-height:20px;color:${C.muted};">${escapeHtml(
              opts.label,
            )}</div>`
          : ""
      }
      <div class="code dm-text" style="font-family:${FONT};font-size:${size}px;line-height:${size + 8}px;font-weight:700;letter-spacing:${spacing}px;padding-left:${spacing}px;color:${C.text};font-variant-numeric:tabular-nums;${SELECT_ALL}">${escapeHtml(
        opts.code,
      )}</div>
      ${
        opts.note
          ? `<div class="dm-muted" style="margin:8px 0 0;font-family:${FONT};font-size:14px;line-height:20px;color:${C.muted};">${escapeHtml(
              opts.note,
            )}</div>`
          : ""
      }
    </td>
  </tr>
</table>`;
};

/** A large figure with its label above: an amount paid, a payout. `value` is trusted HTML. */
export const amountCard = (label: string, value: string, opts: { note?: string } = {}) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 28px;">
  <tr>
    <td style="font-family:${FONT};">
      <div class="dm-muted" style="margin:0 0 2px;font-size:14px;line-height:20px;color:${C.muted};">${escapeHtml(label)}</div>
      <div class="dm-text" style="font-size:34px;line-height:42px;font-weight:700;color:${C.text};letter-spacing:-0.5px;">${value}</div>
      ${
        opts.note
          ? `<div class="dm-muted" style="margin:2px 0 0;font-size:14px;line-height:20px;color:${C.muted};">${opts.note}</div>`
          : ""
      }
    </td>
  </tr>
</table>`;

/**
 * Figures side by side on a panel - a booking's serial and token. They stack
 * on phones. Labels and notes are escaped; `value` is trusted HTML; `code`
 * values get the one-tap select of `codeCard`.
 */
export const splitCard = (
  cells: Array<{ label: string; value: string; sub?: string; code?: boolean }>,
  note?: string,
) => {
  const width = Math.floor(100 / Math.max(cells.length, 1));
  const tds = cells
    .map(
      (c, i) => `<td class="stack" width="${width}%" valign="top" style="padding:20px ${i === cells.length - 1 ? "20px" : "8px"} 18px 20px;">
        <div class="dm-muted" style="margin:0 0 4px;font-family:${FONT};font-size:14px;line-height:20px;color:${C.muted};">${escapeHtml(
          c.label,
        )}</div>
        <div class="${c.code ? "code " : ""}dm-text" style="font-family:${c.code ? FONT_MONO : FONT};font-size:24px;line-height:32px;font-weight:700;letter-spacing:${
          c.code ? "1px" : "0"
        };color:${C.text};${c.code ? SELECT_ALL : ""}">${c.value}</div>
        ${
          c.sub
            ? `<div class="dm-muted" style="margin:2px 0 0;font-family:${FONT};font-size:14px;line-height:20px;color:${C.muted};">${escapeHtml(
                c.sub,
              )}</div>`
            : ""
        }
      </td>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="dm-panel" style="margin:4px 0 ${
    note ? "12px" : "28px"
  };background-color:${C.panel};border-radius:6px;">
  <tr>${tds}</tr>
</table>${note ? paragraph(escapeHtml(note), { muted: true, small: true }) : ""}`;
};

/** A quoted message (a salon's reply, a note). `html` is trusted. */
export const quote = (html: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">
  <tr>
    <td class="dm-rule dm-body" style="padding:2px 0 2px 16px;border-left:3px solid ${C.rule};font-family:${FONT};font-size:16px;line-height:26px;color:${C.body};">${html}</td>
  </tr>
</table>`;

/** A bulleted list. Items are trusted HTML. */
export const bulletList = (items: string[]) =>
  `<ul class="dm-body" style="margin:0 0 20px;padding:0 0 0 22px;font-family:${FONT};font-size:16px;line-height:26px;color:${C.body};">${items
    .map((i) => `<li style="margin:0 0 6px;">${i}</li>`)
    .join("")}</ul>`;

/** A hairline between sections. */
export const divider = () =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;"><tr><td class="dm-rule" style="border-top:1px solid ${C.rule};font-size:0;line-height:0;height:1px;">&nbsp;</td></tr></table>`;

/* ------------------------------------------------------------- dark mode */

/**
 * The dark palette as CSS rules over the `dm-*` classes. `sel` turns a class
 * into the selector(s) it applies under.
 */
const darkRules = (sel: (cls: string) => string) =>
  [
    `${sel("dm-page")}{background-color:${D.page} !important;}`,
    `${sel("dm-text")}{color:${D.text} !important;}`,
    `${sel("dm-body")}{color:${D.body} !important;}`,
    `${sel("dm-muted")}{color:${D.muted} !important;}`,
    `${sel("dm-link")}{color:${D.link} !important;}`,
    `${sel("dm-rule")}{border-color:${D.rule} !important;}`,
    `${sel("dm-rule-strong")}{border-color:${D.ruleStrong} !important;}`,
    `${sel("dm-panel")}{background-color:${D.panel} !important;}`,
    ...TONES.map((t) => `${sel(`dm-panel-${t}`)}{background-color:${DARK_PANEL[t]} !important;}`),
    ...TONES.map((t) => `${sel(`dm-tone-${t}`)}{color:${DARK_TONE_TEXT[t]} !important;}`),
    `${sel("dm-btn2")}{background-color:${D.page} !important;border-color:${D.secondaryBorder} !important;}`,
    `${sel("dm-logo-light")}{display:none !important;}`,
    `${sel("dm-logo-dark")}{display:block !important;max-height:none !important;overflow:visible !important;}`,
  ].join("\n      ");

/* ---------------------------------------------------------------- layout */

export type EmailLayoutOptions = {
  /** The heading, trusted HTML. Also the document <title> (tags stripped). */
  heading: string;
  /** The body, built from the blocks above. */
  body: string;
  /**
   * The grey line inbox lists show after the subject. Plain text, escaped.
   * Without it clients show the first words of the email instead.
   */
  preheader?: string;
  /** Why the recipient got this, in the footer. Trusted HTML. */
  footerNote?: string;
  /**
   * False leaves every link out - logo and footer included. For the
   * verification code: a mail that never carries a link gives a phisher
   * nothing to imitate, and teaches people never to click one for a code.
   */
  links?: boolean;
};

// Pads the preview after the preheader so clients do not fill it with body text.
const PREHEADER_FILLER = "&#847;&zwnj;&nbsp;".repeat(90);

const footerLink = (href: string, label: string) =>
  `<a href="${escapeHtml(href)}" target="_blank" class="dm-muted" style="color:${C.muted};text-decoration:underline;">${escapeHtml(
    label,
  )}</a>`;

/**
 * Wraps a body in the shell every email shares: logo, one 600 px column that
 * narrows to the screen on phones, and the footer.
 */
export const emailLayout = ({ heading, body, preheader, footerNote, links = true }: EmailLayoutOptions) => {
  const year = new Date().getFullYear();
  const home = siteUrl();
  const title = heading.replace(/<[^>]+>/g, "");
  const img = (src: string, cls: string) =>
    `<img src="${escapeHtml(src)}" width="78" height="44" alt="${escapeHtml(
      SITE_NAME,
    )}" class="${cls}" style="display:block;width:78px;height:44px;border:0;outline:none;font-family:${FONT};font-size:24px;line-height:44px;font-weight:700;color:${C.text};">`;
  // The white logo stays hidden (and out of Outlook desktop) unless a dark-mode
  // rule shows it in place of the black one.
  const logo = `${img(config.email.logoUrl, "dm-logo-light dm-text")}<!--[if !mso]><!--><div class="dm-logo-dark" style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${img(
    config.email.logoDarkUrl,
    "",
  )}</div><!--<![endif]-->`;
  const small = `margin:0 0 10px;font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};`;

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>${title}</title>
  <!--[if mso]>
  <noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
  <style>table,td,div,p,a,span,h1,h2{font-family:'Segoe UI',Arial,sans-serif !important;}</style>
  <![endif]-->
  <style>
    :root { color-scheme: light dark; supported-color-schemes: light dark; }
    body { margin:0 !important; padding:0 !important; width:100% !important; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
    table, td { mso-table-lspace:0pt; mso-table-rspace:0pt; }
    img { border:0; outline:none; text-decoration:none; -ms-interpolation-mode:bicubic; }
    a[x-apple-data-detectors] { color:inherit !important; text-decoration:none !important; }
    u + #body a { color:inherit; text-decoration:none; }
    .code { -webkit-user-select:all; user-select:all; }
    @media only screen and (max-width:620px) {
      .container { width:100% !important; }
      .px { padding-left:20px !important; padding-right:20px !important; }
      .top { padding-top:28px !important; }
      .h1 { font-size:22px !important; line-height:30px !important; }
      .stack { display:block !important; width:100% !important; box-sizing:border-box; padding:16px 20px 0 20px !important; }
      .stack:last-child { padding-bottom:16px !important; }
    }
  </style>
  <style>
    @media (prefers-color-scheme: dark) {
      ${darkRules((cls) => `.${cls}`)}
    }
  </style>
  <style>
      ${darkRules((cls) => `[data-ogsc] .${cls}, [data-ogsb] .${cls}`)}
  </style>
</head>
<body id="body" class="dm-page" style="margin:0;padding:0;width:100%;background-color:${C.page};word-spacing:normal;">
  <!--preheader:start--><div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;color:${C.page};">${
    preheader ? escapeHtml(preheader) : ""
  }${PREHEADER_FILLER}</div><!--preheader:end-->
  <div role="article" aria-roledescription="email" aria-label="${escapeHtml(title)}" lang="en" class="dm-page" style="background-color:${C.page};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="dm-page" style="background-color:${C.page};">
    <tr>
      <td align="center">
        <!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
        <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
          <tr>
            <td class="px top" style="padding:40px 32px 32px;">
              ${links ? `<a href="${escapeHtml(home)}" target="_blank" style="text-decoration:none;">${logo}</a>` : logo}
            </td>
          </tr>
          <tr>
            <td class="px" style="padding:0 32px 12px;">
              <h1 class="h1 dm-text" style="margin:0 0 20px;font-family:${FONT};font-size:26px;line-height:34px;font-weight:700;color:${C.text};letter-spacing:-0.3px;">${heading}</h1>
              ${body}
            </td>
          </tr>
          <tr>
            <td class="px" style="padding:8px 32px 40px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr><td class="dm-rule" style="padding:24px 0 0;border-top:1px solid ${C.rule};">
                  ${
                    links
                      ? `<p class="dm-muted" style="${small}">Questions? Visit our ${footerLink(
                          siteLink("/contact"),
                          "Help & Support",
                        )} page.</p>`
                      : ""
                  }
                  ${footerNote ? `<p class="dm-muted" style="${small}">${footerNote}</p>` : ""}
                  <p class="dm-muted" style="${small}">${escapeHtml(SITE_NAME)}${
                    config.email.postalAddress ? ` &middot; ${escapeHtml(config.email.postalAddress)}` : ""
                  }</p>
                  <p class="dm-muted" style="${small}margin:0;">&copy; ${year} ${escapeHtml(SITE_NAME)}${
                    links ? ` &middot; ${footerLink(home, siteHost())}` : ""
                  }</p>
                </td></tr>
              </table>
            </td>
          </tr>
        </table>
        <!--[if mso]></td></tr></table><![endif]-->
      </td>
    </tr>
  </table>
  </div>
</body>
</html>`;
};

/* ------------------------------------------------------------ plain text */

const ENTITIES: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  mdash: "—",
  ndash: "–",
  middot: "·",
  copy: "©",
  bull: "•",
  hellip: "…",
  rarr: "→",
  zwnj: "",
};

const decodeEntities = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      // Invisible fillers (the preheader padding) are dropped.
      if (code === 847 || code === 8204 || code === 65279) return "";
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });

const stripTags = (s: string) => s.replace(/<[^>]+>/g, "");

// Marks a table-cell boundary until lines are assembled.
const CELL = "\u0001";

/**
 * The text/plain twin sent alongside every HTML email. Mail without one scores
 * worse with spam filters, and some people read mail as text only. Derived from
 * the HTML so templates are written once.
 */
export const htmlToText = (html: string) => {
  const text = html
    .replace(/<!--preheader:start-->[\s\S]*?<!--preheader:end-->/g, "")
    .replace(/<head[\s\S]*?<\/head>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    // Line breaks in the source are only whitespace in HTML; tags make the lines.
    .replace(/\s*[\r\n]+\s*/g, " ")
    .replace(/<img[^>]*>/gi, "")
    .replace(/<a\s[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, inner: string) => {
      const label = decodeEntities(stripTags(inner)).replace(/\s+/g, " ").trim();
      const url = decodeEntities(href).trim();
      // A link around nothing but an image (the logo) is left out.
      if (!label) return "";
      if (label === url || url.startsWith("mailto:") || url.startsWith("tel:")) return label;
      return `${label} (${url})`;
    })
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "\n• ")
    .replace(/<h1[^>]*>/gi, "\n\n")
    .replace(/<\/(p|div|h[1-6]|table|blockquote|ul|ol)>/gi, "\n\n")
    .replace(/<\/tr>/gi, "\n")
    .replace(/<\/t[dh]>/gi, CELL);
  return decodeEntities(stripTags(text))
    .split("\n")
    .map((line) => {
      // Cells that share a line are a label and its value ("Date: 6 Dec"), or
      // a report row ("Gulshan | 3 | 1").
      const parts = line
        .split(CELL)
        .map((part) => part.replace(/[ \t ]+/g, " ").trim())
        .filter(Boolean);
      return parts.join(parts.length === 2 ? ": " : " | ");
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};
