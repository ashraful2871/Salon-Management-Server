import config from "../../../config";
import { SITE_NAME } from "../brand";

/**
 * The email design system: one layout and a handful of blocks every template
 * in `emailTemplates.ts` is built from, so all mail looks like the website.
 *
 * Email HTML is not web HTML. Gmail, Outlook and Yahoo drop flexbox, grid,
 * CSS variables and much of a <style> block, so everything here is nested
 * tables with inline styles; the <style> block only carries what is safe to
 * lose (mobile padding, stacking, link colors). Outlook desktop ignores
 * border-radius, which only squares the corners off.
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
  page: "#f5f3ee", // --muted
  surface: "#ffffff", // --surface
  subtle: "#f8f7f2", // --surface-subtle
  text: "#1d1a14", // --foreground
  body: "#3d3a32",
  muted: "#66635a", // --muted-foreground
  border: "#e2e0d7", // --border
  hairline: "#efece4",
  primary: "#976700", // --primary (gold, AA with white text)
  primaryHover: "#855a00", // --primary-hover
  primarySoft: "#fbf1dc", // --primary-soft
  gold: "#bc8200", // --gold
  goldLight: "#ddc78a", // --gold-light
  success: "#036639",
  successSoft: "#e3f8e9",
  warning: "#814d00",
  warningSoft: "#fff0cc",
  danger: "#b7191c",
  dangerSoft: "#ffedeb",
  info: "#1a609e",
  infoSoft: "#e8f3ff",
} as const;

const C = EMAIL_COLORS;

export type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info";

const TONES: Record<Tone, { fg: string; bg: string; border: string }> = {
  neutral: { fg: C.body, bg: C.subtle, border: C.border },
  brand: { fg: C.primaryHover, bg: C.primarySoft, border: C.goldLight },
  success: { fg: C.success, bg: C.successSoft, border: C.success },
  warning: { fg: C.warning, bg: C.warningSoft, border: C.warning },
  danger: { fg: C.danger, bg: C.dangerSoft, border: C.danger },
  info: { fg: C.info, bg: C.infoSoft, border: C.info },
};

// Inter and Outfit are the site's fonts. Apple Mail, iOS and Samsung load them;
// Gmail and Outlook fall back to the system stack, which is fine.
const FONT = "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const FONT_DISPLAY = "Outfit,Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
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

/* ---------------------------------------------------------------- blocks */

/** A body paragraph. `html` is trusted. */
export const paragraph = (html: string, opts: { muted?: boolean; small?: boolean; align?: "left" | "center" } = {}) =>
  `<p style="margin:0 0 16px;font-family:${FONT};font-size:${opts.small ? "13px" : "15px"};line-height:${
    opts.small ? "20px" : "24px"
  };color:${opts.muted ? C.muted : C.body};${opts.align === "center" ? "text-align:center;" : ""}">${html}</p>`;

/** "Hi Rahim," - the name is escaped. */
export const greeting = (name: string | null | undefined) =>
  `<p style="margin:0 0 16px;font-family:${FONT};font-size:16px;line-height:24px;font-weight:600;color:${C.text};">Hi ${escapeHtml(
    name?.trim() || "there",
  )},</p>`;

/** Bold text inside a paragraph. `html` is trusted. */
export const strong = (html: string) => `<strong style="color:${C.text};font-weight:600;">${html}</strong>`;

/** An inline link in the brand color. Both arguments are escaped. */
export const textLink = (href: string, label: string) =>
  `<a href="${escapeHtml(href)}" target="_blank" style="color:${C.primary};font-weight:600;text-decoration:underline;">${escapeHtml(
    label,
  )}</a>`;

/**
 * A pill button that survives Outlook: the colour sits on the table cell, so
 * the whole pill is filled even where the link's padding is ignored.
 */
export const button = (
  href: string,
  label: string,
  opts: { variant?: "primary" | "secondary"; align?: "left" | "center" } = {},
) => {
  const primary = opts.variant !== "secondary";
  const bg = primary ? C.primary : C.surface;
  const fg = primary ? "#ffffff" : C.text;
  const border = primary ? C.primary : C.border;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" ${
    opts.align === "center" ? 'align="center" ' : ""
  }style="margin:8px ${opts.align === "center" ? "auto" : "0"} 24px;">
  <tr>
    <td align="center" bgcolor="${bg}" style="border-radius:999px;background-color:${bg};border:1px solid ${border};">
      <a href="${escapeHtml(href)}" target="_blank" style="display:inline-block;padding:13px 28px;font-family:${FONT};font-size:15px;line-height:20px;font-weight:600;color:${fg};text-decoration:none;border-radius:999px;">${escapeHtml(
        label,
      )}</a>
    </td>
  </tr>
</table>`;
};

/** Under a button: the raw link, for clients that block buttons. */
export const fallbackLink = (url: string) =>
  `<p style="margin:0 0 6px;font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};">Button not working? Copy and paste this link into your browser:</p>
<p style="margin:0 0 20px;font-family:${FONT};font-size:13px;line-height:20px;word-break:break-all;"><a href="${escapeHtml(
    url,
  )}" target="_blank" style="color:${C.primary};text-decoration:underline;">${escapeHtml(url)}</a></p>`;

export type DetailRow = [label: string, valueHtml: string, opts?: { mono?: boolean; strong?: boolean }];

/**
 * Label / value pairs in a bordered card - booking details, receipt lines.
 * Labels are escaped; values are trusted HTML (escape what a person typed).
 */
export const detailsTable = (rows: DetailRow[], opts: { title?: string } = {}) => {
  const shown = rows.filter(([, value]) => value !== "" && value != null);
  if (!shown.length) return "";
  const cells = shown
    .map(([label, value, o], i) => {
      const line = i < shown.length - 1 ? `border-bottom:1px solid ${C.hairline};` : "";
      return `<tr>
      <td valign="top" style="padding:12px 16px;${line}font-family:${FONT};font-size:14px;line-height:20px;color:${C.muted};width:42%;">${escapeHtml(
        label,
      )}</td>
      <td valign="top" align="right" style="padding:12px 16px;${line}font-family:${
        o?.mono ? FONT_MONO : FONT
      };font-size:14px;line-height:20px;color:${C.text};font-weight:${o?.strong ? 700 : 500};text-align:right;word-break:break-word;">${value}</td>
    </tr>`;
    })
    .join("");
  return `${
    opts.title
      ? `<p style="margin:8px 0 8px;font-family:${FONT};font-size:12px;line-height:16px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:${C.muted};">${escapeHtml(
          opts.title,
        )}</p>`
      : ""
  }<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;border:1px solid ${C.border};border-radius:12px;border-collapse:separate;background-color:${C.surface};">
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
        `<th align="${c.align ?? "left"}" style="padding:10px 12px;background-color:${C.subtle};border-bottom:1px solid ${C.border};font-family:${FONT};font-size:12px;line-height:16px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:${C.muted};text-align:${
          c.align ?? "left"
        };">${escapeHtml(c.label)}</th>`,
    )
    .join("");
  const body = rows
    .map(
      (r, i) =>
        `<tr>${r
          .map(
            (cell, j) =>
              `<td align="${columns[j]?.align ?? "left"}" style="padding:10px 12px;${
                i < rows.length - 1 ? `border-bottom:1px solid ${C.hairline};` : ""
              }font-family:${FONT};font-size:14px;line-height:20px;color:${C.text};text-align:${columns[j]?.align ?? "left"};">${cell}</td>`,
          )
          .join("")}</tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;border:1px solid ${C.border};border-radius:12px;border-collapse:separate;overflow:hidden;">
  <tr>${head}</tr>
  ${body}
</table>`;
};

/** A tinted box with a coloured edge: notices, warnings, policies. `html` is trusted. */
export const callout = (html: string, tone: Tone = "neutral", title?: string) => {
  const t = TONES[tone];
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">
  <tr>
    <td style="padding:14px 18px;background-color:${t.bg};border-left:4px solid ${t.border};border-radius:8px;font-family:${FONT};font-size:14px;line-height:22px;color:${
      tone === "neutral" ? C.body : t.fg
    };">
      ${
        title
          ? `<div style="font-weight:700;margin:0 0 4px;color:${tone === "neutral" ? C.text : t.fg};">${escapeHtml(title)}</div>`
          : ""
      }${html}
    </td>
  </tr>
</table>`;
};

/** A small coloured pill, e.g. "Confirmed" above the heading or "Paid" in a receipt. */
export const badge = (text: string, tone: Tone = "brand") => {
  const t = TONES[tone];
  return `<span style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:${t.bg};color:${t.fg};font-family:${FONT};font-size:12px;line-height:16px;font-weight:600;letter-spacing:0.02em;">${escapeHtml(
    text,
  )}</span>`;
};

const SELECT_ALL = "-webkit-user-select:all;-moz-user-select:all;-ms-user-select:all;user-select:all;";

/**
 * A code to type or read out (verification code, start code, booking token).
 * The code is one unbroken run of characters with `user-select: all`, so one
 * tap or double-click selects all of it, and Gmail and Apple Mail can offer
 * their own "Copy code" / AutoFill for it. All arguments are escaped.
 */
export const codeCard = (opts: { label: string; code: string; note?: string; size?: "lg" | "md" }) => {
  const size = opts.size === "md" ? 26 : 36;
  const spacing = opts.size === "md" ? 4 : 8;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">
  <tr>
    <td align="center" style="padding:22px 16px 20px;background-color:${C.primarySoft};border:1px dashed ${C.goldLight};border-radius:12px;">
      <div style="font-family:${FONT};font-size:12px;line-height:16px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:${C.primaryHover};margin:0 0 10px;">${escapeHtml(
        opts.label,
      )}</div>
      <div class="code" style="font-family:${FONT_MONO};font-size:${size}px;line-height:${size + 8}px;font-weight:700;letter-spacing:${spacing}px;padding-left:${spacing}px;color:${C.text};${SELECT_ALL}">${escapeHtml(
        opts.code,
      )}</div>
      ${
        opts.note
          ? `<div style="font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};margin:10px 0 0;">${escapeHtml(opts.note)}</div>`
          : ""
      }
    </td>
  </tr>
</table>`;
};

/** A large figure: the amount on a receipt, a payout, a serial. `value` is trusted HTML. */
export const amountCard = (label: string, value: string, opts: { tone?: Tone; note?: string } = {}) => {
  const fg = opts.tone && opts.tone !== "neutral" ? TONES[opts.tone].fg : C.text;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">
  <tr>
    <td align="center" style="padding:22px 16px;background-color:${C.subtle};border:1px solid ${C.border};border-radius:12px;">
      <div style="font-family:${FONT};font-size:12px;line-height:16px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:${C.muted};margin:0 0 8px;">${escapeHtml(
        label,
      )}</div>
      <div style="font-family:${FONT_DISPLAY};font-size:32px;line-height:40px;font-weight:700;color:${fg};">${value}</div>
      ${
        opts.note
          ? `<div style="font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};margin:8px 0 0;">${opts.note}</div>`
          : ""
      }
    </td>
  </tr>
</table>`;
};

/**
 * Two (or more) figures side by side in the brand tint - a booking's serial
 * and token. They stack on phones. Labels and notes are escaped; `value` is
 * trusted HTML; `code` values get the one-tap select of `codeCard`.
 */
export const splitCard = (
  cells: Array<{ label: string; value: string; sub?: string; code?: boolean }>,
  note?: string,
) => {
  const width = Math.floor(100 / Math.max(cells.length, 1));
  const tds = cells
    .map(
      (c, i) => `<td class="stack${i > 0 ? " stack-split" : ""}" width="${width}%" align="center" valign="top" style="padding:20px 12px 16px;${
        i > 0 ? `border-left:1px solid ${C.goldLight};` : ""
      }">
        <div style="font-family:${FONT};font-size:12px;line-height:16px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:${C.primaryHover};margin:0 0 8px;">${escapeHtml(
          c.label,
        )}</div>
        <div${c.code ? ' class="code"' : ""} style="font-family:${c.code ? FONT_MONO : FONT_DISPLAY};font-size:${c.code ? 24 : 28}px;line-height:34px;font-weight:700;letter-spacing:${
          c.code ? "3px" : "0"
        };color:${C.text};${c.code ? SELECT_ALL : ""}">${c.value}</div>
        ${c.sub ? `<div style="font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};margin:4px 0 0;">${escapeHtml(c.sub)}</div>` : ""}
      </td>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;background-color:${C.primarySoft};border:1px dashed ${C.goldLight};border-radius:12px;border-collapse:separate;">
  <tr>${tds}</tr>${
    note
      ? `<tr><td colspan="${cells.length}" align="center" style="padding:0 16px 18px;font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};">${escapeHtml(note)}</td></tr>`
      : ""
  }
</table>`;
};

/** A quoted message (a salon's reply, a note). `html` is trusted. */
export const quote = (html: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">
  <tr>
    <td style="padding:14px 18px;background-color:${C.subtle};border-left:4px solid ${C.gold};border-radius:8px;font-family:${FONT};font-size:15px;line-height:24px;color:${C.body};font-style:italic;">${html}</td>
  </tr>
</table>`;

/** A bulleted list. Items are trusted HTML. */
export const bulletList = (items: string[]) =>
  `<ul style="margin:0 0 20px;padding:0 0 0 20px;font-family:${FONT};font-size:15px;line-height:24px;color:${C.body};">${items
    .map((i) => `<li style="margin:0 0 6px;">${i}</li>`)
    .join("")}</ul>`;

/** A small heading inside the body, for emails with several sections. */
export const subheading = (text: string) =>
  `<h2 style="margin:8px 0 12px;font-family:${FONT_DISPLAY};font-size:17px;line-height:24px;font-weight:700;color:${C.text};">${escapeHtml(
    text,
  )}</h2>`;

/** A hairline between sections. */
export const divider = () =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;"><tr><td style="border-top:1px solid ${C.hairline};font-size:0;line-height:0;height:1px;">&nbsp;</td></tr></table>`;

/* ---------------------------------------------------------------- layout */

export type EmailLayoutOptions = {
  /** The big heading, trusted HTML. Also the document <title> (tags stripped). */
  heading: string;
  /** The body, built from the blocks above. */
  body: string;
  /**
   * The grey line inbox lists show after the subject. Plain text, escaped.
   * Without it clients show the first words of the email, i.e. the logo's alt text.
   */
  preheader?: string;
  /** A pill above the heading: "Confirmed", "Receipt", "Action needed". */
  badge?: { text: string; tone?: Tone };
  /** Why the recipient got this, under the footer links. Trusted HTML. */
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

/**
 * Wraps a body in the branded shell: logo header with the gold accent, white
 * card, footer with the site links. The whole template is a centred 600 px
 * table that narrows to the screen on phones.
 */
export const emailLayout = ({ heading, body, preheader, badge: tag, footerNote, links = true }: EmailLayoutOptions) => {
  const year = new Date().getFullYear();
  const home = siteUrl();
  const title = heading.replace(/<[^>]+>/g, "");
  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no">
  <meta name="color-scheme" content="light only">
  <meta name="supported-color-schemes" content="light only">
  <title>${title}</title>
  <!--[if mso]>
  <noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
  <style>table,td,div,p,a,span,h1,h2{font-family:'Segoe UI',Arial,sans-serif !important;}</style>
  <![endif]-->
  <!--[if !mso]><!-->
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@600;700&display=swap" rel="stylesheet">
  <!--<![endif]-->
  <style>
    :root { color-scheme: light only; supported-color-schemes: light only; }
    body { margin:0 !important; padding:0 !important; width:100% !important; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
    table, td { mso-table-lspace:0pt; mso-table-rspace:0pt; }
    img { border:0; outline:none; text-decoration:none; -ms-interpolation-mode:bicubic; }
    a[x-apple-data-detectors] { color:inherit !important; text-decoration:none !important; }
    u + #body a { color:inherit; text-decoration:none; }
    .code { -webkit-user-select:all; user-select:all; }
    @media only screen and (max-width:620px) {
      .container { width:100% !important; }
      .outer { padding:16px 10px !important; }
      .card-pad { padding:28px 22px !important; }
      .sign-pad { padding:0 22px 28px !important; }
      .head-pad { padding:24px 22px 18px !important; }
      .heading { font-size:22px !important; line-height:30px !important; }
      .stack { display:block !important; width:100% !important; box-sizing:border-box; }
      .stack-split { border-left:0 !important; border-top:1px solid ${C.goldLight} !important; }
      .code { font-size:30px !important; letter-spacing:6px !important; }
    }
  </style>
</head>
<body id="body" style="margin:0;padding:0;width:100%;background-color:${C.page};word-spacing:normal;">
  <!--preheader:start--><div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;color:${C.page};">${
    preheader ? escapeHtml(preheader) : ""
  }${PREHEADER_FILLER}</div><!--preheader:end-->
  <div role="article" aria-roledescription="email" aria-label="${escapeHtml(title)}" lang="en" style="background-color:${C.page};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${C.page};">
    <tr>
      <td align="center" class="outer" style="padding:32px 16px;">
        <!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
        <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
          <tr>
            <td style="background-color:${C.surface};border:1px solid ${C.border};border-radius:16px;overflow:hidden;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td height="4" bgcolor="${C.gold}" style="height:4px;line-height:4px;font-size:0;background-color:${C.gold};background-image:linear-gradient(90deg,#d19000,${C.gold},#ac7400);border-radius:16px 16px 0 0;">&nbsp;</td>
                </tr>
                <tr>
                  <td align="center" class="head-pad" style="padding:28px 40px 20px;border-bottom:1px solid ${C.hairline};">
                    ${links ? `<a href="${escapeHtml(home)}" target="_blank" style="text-decoration:none;">` : ""}
                      <img src="${escapeHtml(config.email.logoUrl)}" width="120" height="71" alt="${escapeHtml(
                        SITE_NAME,
                      )}" style="display:block;width:120px;max-width:120px;height:auto;border:0;font-family:${FONT_DISPLAY};font-size:26px;line-height:32px;font-weight:700;color:${C.text};">
                    ${links ? "</a>" : ""}
                  </td>
                </tr>
                <tr>
                  <td class="card-pad" style="padding:36px 40px 20px;">
                    ${tag ? `<div style="margin:0 0 14px;">${badge(tag.text, tag.tone ?? "brand")}</div>` : ""}
                    <h1 class="heading" style="margin:0 0 20px;font-family:${FONT_DISPLAY};font-size:26px;line-height:34px;font-weight:700;color:${C.text};letter-spacing:-0.01em;">${heading}</h1>
                    ${body}
                  </td>
                </tr>
                <tr>
                  <td class="sign-pad" style="padding:0 40px 32px;">
                    <p style="margin:0;font-family:${FONT};font-size:15px;line-height:24px;color:${C.body};">Thanks,<br><strong style="color:${C.text};">The ${escapeHtml(
                      SITE_NAME,
                    )} team</strong></p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:28px 24px 8px;font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};">
              <p style="margin:0 0 8px;font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};">
                <strong style="color:${C.text};">${escapeHtml(SITE_NAME)}</strong> &middot; Book trusted salons near you
              </p>
              ${
                links
                  ? `<p style="margin:0 0 12px;font-family:${FONT};font-size:13px;line-height:20px;">
                <a href="${escapeHtml(home)}" target="_blank" style="color:${C.primary};text-decoration:none;font-weight:600;">Website</a>
                <span style="color:${C.border};">&nbsp;&nbsp;|&nbsp;&nbsp;</span>
                <a href="${escapeHtml(siteLink("/dashboard"))}" target="_blank" style="color:${C.primary};text-decoration:none;font-weight:600;">My account</a>
                <span style="color:${C.border};">&nbsp;&nbsp;|&nbsp;&nbsp;</span>
                <a href="${escapeHtml(siteLink("/contact"))}" target="_blank" style="color:${C.primary};text-decoration:none;font-weight:600;">Help &amp; support</a>
              </p>`
                  : ""
              }
              ${
                footerNote
                  ? `<p style="margin:0 0 12px;font-family:${FONT};font-size:12px;line-height:18px;color:${C.muted};">${footerNote}</p>`
                  : ""
              }
              <p style="margin:0;font-family:${FONT};font-size:12px;line-height:18px;color:${C.muted};">&copy; ${year} ${escapeHtml(
                SITE_NAME,
              )}. All rights reserved.</p>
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

/**
 * The text/plain twin sent alongside every HTML email. Mail without one scores
 * worse with spam filters, and some people read mail as text only. Derived from
 * the HTML so templates are written once.
 */
// Marks a table-cell boundary until lines are assembled.
const CELL = "\u0001";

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
