import { SITE_NAME } from "./brand";
import {
  amountCard,
  badge,
  bulletList,
  button,
  callout,
  codeCard,
  DetailRow,
  detailsTable,
  divider,
  emailLayout,
  escapeHtml,
  escapeMultiline,
  fallbackLink,
  greeting,
  paragraph,
  quote,
  siteLink,
  splitCard,
  strong,
  subheading,
  textLink,
  Tone,
} from "./email/layout";

/**
 * Every email the API sends, each one a function that returns a complete HTML
 * document. They are all built from the blocks in `email/layout.ts`, so every
 * mail carries the same logo, colours and footer as the website.
 *
 * Values a person typed (names, notes, reasons, review replies) are escaped
 * here; amounts, dates and ids built by the server are passed through.
 */

// Kept here so existing imports (`escapeHtml` from emailTemplates) still work.
export { escapeHtml };

const BOOKINGS_PATH = "/dashboard/appointments";
const WALLET_PATH = "/dashboard/wallet";
const CALENDAR_PATH = "/dashboard/calendar";

const safe = (value: string | null | undefined) => escapeHtml(value ?? "");

/** "If you think this is a mistake, contact us and quote this email." */
const contactLine = (contactUrl: string) =>
  paragraph(
    `If you think this is a mistake, ${textLink(contactUrl, "contact us")} and quote this email.`,
    { muted: true, small: true },
  );

/** A "Reason" box, or nothing when there is no reason. */
const reasonBox = (reason: string | null | undefined, tone: Tone = "neutral", title = "Reason") =>
  reason?.trim() ? callout(escapeMultiline(reason.trim()), tone, title) : "";

/* ------------------------------------------------------------- bookings */

export const getBookingConfirmationTemplate = (
  customerName: string,
  salonName: string,
  serviceName: string,
  date: string,
  time: string,
  price: string,
  // Trailing and optional so the six positional arguments above keep their
  // meaning. Bookings made before tokens existed simply have none.
  identity?: {
    token?: string | null;
    serialNumber?: number | null;
    staffName?: string | null;
    counterName?: string | null;
  }
) => {
  const token = identity?.token;
  const serialNumber = identity?.serialNumber;
  // A serial only means something within its queue - salon + service +
  // counter + day - so it is always shown with the queue it belongs to.
  const serialQueue = [serviceName, identity?.counterName].filter(Boolean).join(" · ");

  // The one thing the customer has to have at the counter, so it gets its own
  // card above the details rather than a row inside them.
  const cells: Parameters<typeof splitCard>[0] = [];
  if (serialNumber != null) {
    cells.push({ label: "Your place in line", value: `Serial #${serialNumber}`, sub: serialQueue });
  }
  if (token) cells.push({ label: "Booking token", value: safe(token), code: true });
  const identityCard = cells.length
    ? splitCard(
        cells,
        `Show this${token ? " token" : ""} at the salon counter${
          serialNumber != null ? " - your serial is the order you will be called in for this service and counter" : ""
        }.`,
      )
    : "";

  return emailLayout({
    heading: "Your appointment is confirmed",
    badge: { text: "Booking confirmed", tone: "success" },
    preheader: `${salonName} · ${serviceName} on ${date} at ${time}${token ? ` · Token ${token}` : ""}`,
    body: `${greeting(customerName)}
      ${paragraph(`Your appointment at ${strong(safe(salonName))} is booked. Here is everything you need for your visit.`)}
      ${identityCard}
      ${detailsTable(
        [
          ["Salon", safe(salonName)],
          ["Service", safe(serviceName)],
          ["Date", safe(date)],
          ["Time", safe(time)],
          ["Stylist", safe(identity?.staffName)],
          ["Counter", safe(identity?.counterName)],
          ["Price", safe(price), { strong: true }],
        ],
        { title: "Booking details" },
      )}
      ${button(siteLink(BOOKINGS_PATH), "View my booking")}
      ${callout(
        "Need to change plans? Reschedule or cancel from <strong>My bookings</strong>, or contact the salon, so they can offer the time to someone else.",
        "neutral",
      )}
      ${paragraph("We look forward to seeing you!")}`,
    footerNote: `You are receiving this because you booked an appointment on ${SITE_NAME}.`,
  });
};

/**
 * Tells a salon owner that a customer has just booked. Laid out for the
 * counter: the serial and token are what the customer will give on arrival,
 * and the amount due is what is left to collect once the deposit is counted.
 */
export const getNewBookingOwnerTemplate = (booking: {
  ownerName: string;
  salonName: string;
  customerName: string;
  serviceName: string;
  counterName?: string | null;
  serialNumber?: number | null;
  token?: string | null;
  date: string;
  time: string;
  dueAtCounter: string;
}) =>
  emailLayout({
    heading: "You have a new booking",
    badge: { text: "New booking", tone: "brand" },
    preheader: `${booking.customerName} booked ${booking.serviceName} on ${booking.date} at ${booking.time}.`,
    body: `${greeting(booking.ownerName)}
      ${paragraph(
        `${strong(safe(booking.customerName))} has booked ${strong(safe(booking.serviceName))} at ${safe(booking.salonName)}.`,
      )}
      ${splitCard([
        { label: "Serial", value: booking.serialNumber ? `#${booking.serialNumber}` : "&mdash;" },
        { label: "Token", value: booking.token ? safe(booking.token) : "&mdash;", code: !!booking.token },
      ])}
      ${detailsTable(
        [
          ["Customer", safe(booking.customerName)],
          ["Service", safe(booking.serviceName)],
          ["Counter", booking.counterName ? safe(booking.counterName) : "&mdash;"],
          ["Date", safe(booking.date)],
          ["Time", safe(booking.time)],
          ["Due at the counter", safe(booking.dueAtCounter), { strong: true }],
        ],
        { title: "Booking details" },
      )}
      ${button(siteLink(CALENDAR_PATH), "Open calendar")}`,
    footerNote: `You get these because booking emails are on for ${safe(
      booking.salonName,
    )}. Change it in Settings &rarr; Notifications.`,
  });

/**
 * The 24-hour and 2-hour booking reminders. Everything the customer needs at
 * the counter (token, serial, what is left to pay) plus the one thing that
 * costs money if they forget it: when free cancellation closes.
 */
export const getBookingReminderTemplate = (reminder: {
  customerName: string;
  when: "tomorrow" | "in 2 hours";
  salonName: string;
  salonAddress: string;
  salonPhone: string;
  serviceName: string;
  date: string;
  time: string;
  token: string | null;
  serialNumber: number | null;
  dueAtSalon: string;
  /** Sentence about the cancellation deadline, already worded (may hold <strong>). */
  cancellation: string;
  manageUrl: string;
}) =>
  emailLayout({
    heading: reminder.when === "tomorrow" ? "Your appointment is tomorrow" : "Your appointment is in 2 hours",
    badge: { text: "Reminder", tone: "info" },
    preheader: `${reminder.serviceName} at ${reminder.salonName}, ${reminder.date} at ${reminder.time}.`,
    body: `${greeting(reminder.customerName)}
      ${paragraph(
        `A quick reminder of your ${strong(safe(reminder.serviceName))} at ${strong(safe(reminder.salonName))}, ${reminder.when}.`,
      )}
      ${
        reminder.token
          ? codeCard({ label: "Booking token", code: reminder.token, note: "Show it at the counter when you arrive.", size: "md" })
          : ""
      }
      ${detailsTable(
        [
          ["Date", safe(reminder.date)],
          ["Time", safe(reminder.time)],
          ["Serial", reminder.serialNumber ? `#${reminder.serialNumber}` : ""],
          ["Pay at the salon", safe(reminder.dueAtSalon), { strong: true }],
          ["Address", safe(reminder.salonAddress)],
          ["Phone", safe(reminder.salonPhone)],
        ],
        { title: "Appointment" },
      )}
      ${callout(reminder.cancellation, "warning", "Cancellation")}
      ${button(reminder.manageUrl, "Manage booking")}`,
    footerNote: `You are receiving this because you have an upcoming booking on ${SITE_NAME}.`,
  });

/** The salon moved a customer's booking to another time. Deposit and price stay. */
export const getBookingRescheduledTemplate = (notice: {
  name: string;
  salonName: string;
  serviceName: string;
  token: string | null;
  from: string;
  to: string;
  contactUrl: string;
}) =>
  emailLayout({
    heading: `Your booking moved to ${escapeHtml(notice.to)}`,
    badge: { text: "Rescheduled", tone: "info" },
    preheader: `${notice.salonName} moved your ${notice.serviceName} to ${notice.to}.`,
    body: `${greeting(notice.name)}
      ${paragraph(
        `${strong(safe(notice.salonName))} moved your booking${
          notice.token ? ` ${strong(safe(notice.token))}` : ""
        } for ${safe(notice.serviceName)}.`,
      )}
      ${detailsTable([
        ["Was", `<span style="text-decoration:line-through;color:#66635a;">${safe(notice.from)}</span>`],
        ["Now", safe(notice.to), { strong: true }],
      ])}
      ${paragraph(
        "Your deposit and price are unchanged. If the new time does not suit you, contact the salon or cancel from your bookings.",
      )}
      ${button(siteLink(BOOKINGS_PATH), "View my bookings")}
      ${contactLine(notice.contactUrl)}`,
  });

/** An admin cancelled a booking on the customer's behalf. Sent to the customer and the salon. */
export const getBookingCancelledByAdminTemplate = (notice: {
  audience: "customer" | "salon";
  name: string;
  salonName: string;
  serviceName: string;
  when: string;
  token: string | null;
  reason: string;
  refund: string | null;
  contactUrl: string;
}) =>
  emailLayout({
    heading: "Booking cancelled",
    badge: { text: "Cancelled", tone: "danger" },
    preheader: `${notice.serviceName} at ${notice.salonName} on ${notice.when} was cancelled.`,
    body: `${greeting(notice.name)}
      ${paragraph(
        `${SITE_NAME} cancelled ${notice.audience === "customer" ? "your" : "a"} booking${
          notice.token ? ` ${strong(safe(notice.token))}` : ""
        } for ${safe(notice.serviceName)} at ${safe(notice.salonName)} on ${safe(notice.when)}${
          notice.audience === "customer" ? "" : " on the customer's behalf"
        }.`,
      )}
      ${reasonBox(notice.reason)}
      ${
        notice.audience === "customer"
          ? notice.refund
            ? amountCard("Returned to your wallet", safe(notice.refund), { tone: "success", note: "Your full deposit is back." })
            : ""
          : paragraph("The slot is open again. Nothing is deducted from your earnings.")
      }
      ${contactLine(notice.contactUrl)}`,
  });

/* ---------------------------------------------------------------- account */

export const getPasswordResetTemplate = (userName: string, resetUrl: string, expiresInMinutes: number) =>
  emailLayout({
    heading: "Reset your password",
    badge: { text: "Account security", tone: "info" },
    preheader: `Choose a new password for your ${SITE_NAME} account. The link expires in ${expiresInMinutes} minutes.`,
    body: `${greeting(userName)}
      ${paragraph(
        `We received a request to reset the password for your ${SITE_NAME} account. Click the button below to choose a new one.`,
      )}
      ${button(resetUrl, "Reset password")}
      ${callout(
        `This link expires in <strong>${expiresInMinutes} minutes</strong> and can only be used once.`,
        "warning",
      )}
      ${fallbackLink(resetUrl)}`,
    footerNote:
      "Didn't ask for this? You can safely ignore this email - your password will not change.",
  });

/**
 * The 6-digit code for sign-up and for a new email address. No link or button
 * at all (`links: false`): the code is typed into the page that asked for it,
 * and a mail that only ever carries a code gives a phisher nothing to imitate.
 *
 * Copying: an email cannot run a script, so a "Copy" button of our own is not
 * possible. What makes copying easy is the shape of the mail - the code in the
 * subject (set by the caller), the preheader and one unbroken run of digits
 * next to the words "verification code" is what Gmail looks for to show its
 * own "Copy code" button, and what Apple Mail uses for AutoFill. The code is
 * also `user-select: all`, so one tap or double-click selects all of it.
 */
export const getOtpEmailTemplate = (userName: string, code: string, expiresInMinutes: number) =>
  emailLayout({
    heading: "Your verification code",
    preheader: `Your ${SITE_NAME} verification code is ${code}. It expires in ${expiresInMinutes} minutes.`,
    links: false,
    body: `${greeting(userName)}
      ${paragraph(`Use this verification code to confirm your email address on ${SITE_NAME}:`)}
      ${codeCard({
        label: "Verification code",
        code,
        note: "Tap and hold or double-click the code to copy it.",
      })}
      ${paragraph(`This code expires in ${strong(`${expiresInMinutes} minutes`)} and works once.`, { align: "center" })}
      ${callout(
        `Never share this code with anyone. ${SITE_NAME} will never ask you for it by phone, chat or email.`,
        "neutral",
        "Keep this code private",
      )}`,
    footerNote:
      "Didn't try to sign up or change your email? You can ignore this email - nothing changes without the code.",
  });

/**
 * Sent to the address an account just moved away from. If the owner did not
 * make the change, this is the only warning they get - the new address now
 * receives every password reset, so it has to reach the old inbox.
 */
export const getEmailChangedNoticeTemplate = (userName: string, newEmail: string) =>
  emailLayout({
    heading: "Your email address was changed",
    badge: { text: "Security notice", tone: "warning" },
    preheader: `The email on your ${SITE_NAME} account is now ${newEmail}.`,
    body: `${greeting(userName)}
      ${paragraph(`The email address on your ${SITE_NAME} account was just changed.`)}
      ${detailsTable([["New email address", safe(newEmail), { strong: true }]])}
      ${paragraph(
        "From now on, sign in with the new address. Booking confirmations, receipts and password reset links will be sent there instead of here.",
      )}
      ${callout(
        `If you did not make this change, ${textLink(siteLink("/contact"), "contact support")} straight away - someone may have access to your account.`,
        "danger",
        "Wasn't you?",
      )}`,
    footerNote: `This security notice was sent to the previous email address on your ${SITE_NAME} account.`,
  });

/**
 * Sent when a Google account is linked to an existing, verified account. From
 * then on that Google login opens this account, so the owner has to hear of it.
 */
export const getGoogleLinkedNoticeTemplate = (userName: string) =>
  emailLayout({
    heading: "Google sign-in was added",
    badge: { text: "Security notice", tone: "info" },
    preheader: `You can now sign in to ${SITE_NAME} with Google.`,
    body: `${greeting(userName)}
      ${paragraph(
        `Google sign-in was added to your ${SITE_NAME} account. You can now sign in with Google as well as with your password.`,
      )}
      ${callout(
        `If this wasn't you, ${textLink(siteLink("/forgot-password"), "reset your password")} and ${textLink(
          siteLink("/contact"),
          "contact support",
        )}.`,
        "danger",
        "Wasn't you?",
      )}`,
    footerNote: `This security notice was sent to the email address on your ${SITE_NAME} account.`,
  });

export const getAccountSuspendedTemplate = (notice: {
  name: string;
  reason: string;
  until?: Date | null;
  contactUrl: string;
}) =>
  emailLayout({
    heading: `Your ${SITE_NAME} account is suspended`,
    badge: { text: "Account suspended", tone: "warning" },
    preheader: `Your ${SITE_NAME} account is suspended${notice.until ? ` until ${notice.until.toUTCString()}` : ""}.`,
    body: `${greeting(notice.name)}
      ${paragraph(
        `We have suspended your ${SITE_NAME} account${
          notice.until ? ` until ${strong(notice.until.toUTCString())}` : ""
        }. While it is suspended you cannot sign in or book.`,
      )}
      ${reasonBox(notice.reason, "warning")}
      ${notice.until ? paragraph("Your account reactivates on its own when the suspension ends.") : ""}
      ${contactLine(notice.contactUrl)}`,
  });

export const getAccountBlockedTemplate = (notice: { name: string; reason: string; contactUrl: string }) =>
  emailLayout({
    heading: `Your ${SITE_NAME} account is blocked`,
    badge: { text: "Account blocked", tone: "danger" },
    preheader: `Your ${SITE_NAME} account has been blocked.`,
    body: `${greeting(notice.name)}
      ${paragraph(`We have blocked your ${SITE_NAME} account. You can no longer sign in or book.`)}
      ${reasonBox(notice.reason, "danger")}
      ${contactLine(notice.contactUrl)}`,
  });

export const getAccountReactivatedTemplate = (notice: { name: string; signInUrl: string }) =>
  emailLayout({
    heading: `Your ${SITE_NAME} account is active again`,
    badge: { text: "Account active", tone: "success" },
    preheader: "You can sign in and book as usual.",
    body: `${greeting(notice.name)}
      ${paragraph(`Good news - your ${SITE_NAME} account is active again. You can sign in and book as usual.`)}
      ${button(notice.signInUrl, "Sign in")}`,
  });

/** To a customer or owner when support starts a read-only "View as" of their account. */
export const getImpersonationNoticeTemplate = (notice: { name: string; minutes: number; contactUrl: string }) =>
  emailLayout({
    heading: `${SITE_NAME} support viewed your account`,
    badge: { text: "Support access", tone: "info" },
    preheader: "A read-only view of your account was opened to help with a request.",
    body: `${greeting(notice.name)}
      ${paragraph(
        `A member of the ${SITE_NAME} support team opened a read-only view of your account to help with a request.`,
      )}
      ${callout(
        `The view lasts at most <strong>${notice.minutes} minutes</strong> and cannot change, book, cancel or pay for anything.`,
        "info",
      )}
      ${paragraph(`If you did not ask us for help, ${textLink(notice.contactUrl, "contact us")}.`, { muted: true, small: true })}`,
  });

/* ------------------------------------------------------------ wallet money */

/**
 * The top-up receipt. This is the customer's proof of payment, so every field
 * they might have to quote to support belongs on it - above all the
 * transaction id, which is the same string the wallet page shows and the only
 * handle either side has on a gateway payment.
 */
export const getWalletTopupInvoiceTemplate = (invoice: {
  customerName: string;
  transactionId: string;
  amount: string;
  availableBalance: string;
  method: string;
  gatewayRef: string | null;
  paidAt: Date;
  provider: string;
}) => {
  const paidAt = invoice.paidAt.toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });

  return emailLayout({
    heading: "Payment receipt",
    badge: { text: "Payment received", tone: "success" },
    preheader: `${invoice.amount} was added to your ${SITE_NAME} wallet. Transaction ${invoice.transactionId}.`,
    body: `${greeting(invoice.customerName)}
      ${paragraph(`Thank you - we have received your payment and added it to your ${SITE_NAME} wallet.`)}
      ${amountCard("Amount paid", safe(invoice.amount), { tone: "success", note: safe(paidAt) })}
      ${detailsTable(
        [
          ["Transaction ID", safe(invoice.transactionId), { mono: true }],
          ["Gateway reference", invoice.gatewayRef ? safe(invoice.gatewayRef) : "&mdash;", { mono: true }],
          ["Payment method", safe(invoice.method)],
          ["Paid via", safe(invoice.provider)],
          ["Date", safe(paidAt)],
          ["Status", badge("Paid", "success")],
          ["Available balance", safe(invoice.availableBalance), { strong: true }],
        ],
        { title: "Transaction details" },
      )}
      ${button(siteLink(WALLET_PATH), "View my wallet")}
      ${callout(
        "Keep the transaction ID - it is what support needs to trace this payment. Your balance is used to hold booking deposits; nothing is charged until you complete or miss an appointment.",
        "neutral",
      )}`,
    footerNote: `This is your receipt for a payment made on ${SITE_NAME}. Please keep it for your records.`,
  });
};

export const getDepositReleasedTemplate = (customerName: string, amount: string, salonName: string) =>
  emailLayout({
    heading: "Your deposit has been returned",
    badge: { text: "Refund", tone: "success" },
    preheader: `${amount} is back in your wallet.`,
    body: `${greeting(customerName)}
      ${paragraph(`Your deposit for the cancelled booking at ${strong(safe(salonName))} has been returned to your wallet.`)}
      ${amountCard("Returned to your wallet", safe(amount), { tone: "success", note: "Available to spend straight away." })}
      ${button(siteLink(WALLET_PATH), "View my wallet")}`,
  });

export const getDepositForfeitedTemplate = (customerName: string, amount: string, salonName: string) =>
  emailLayout({
    heading: "Your deposit was forfeited",
    badge: { text: "No-show", tone: "warning" },
    preheader: `Your booking at ${salonName} was marked as a no-show.`,
    body: `${greeting(customerName)}
      ${paragraph(
        `Your booking at ${strong(safe(salonName))} was marked as a no-show, so the deposit has been forfeited.`,
      )}
      ${amountCard("Deposit forfeited", safe(amount), { tone: "danger" })}
      ${callout(
        "Think this is wrong? You can appeal within <strong>48 hours</strong> from your bookings page and an admin will review it.",
        "info",
        "You can appeal",
      )}
      ${button(siteLink(BOOKINGS_PATH), "Go to my bookings")}`,
  });

/** A no-show appeal (or an admin's reversal) was decided. */
export const getAppealResolvedTemplate = (
  customerName: string,
  salonName: string,
  outcome: { approve: boolean; amount: string; refunded: boolean; note?: string }
) =>
  outcome.approve
    ? emailLayout({
        heading: "Your appeal was upheld",
        badge: { text: "Appeal upheld", tone: "success" },
        preheader: `We reversed the no-show at ${salonName}.`,
        body: `${greeting(customerName)}
          ${paragraph(`We reviewed the no-show on your booking at ${strong(safe(salonName))} and reversed it.`)}
          ${
            outcome.refunded
              ? amountCard("Returned to your wallet", safe(outcome.amount), { tone: "success" })
              : ""
          }
          ${paragraph("Sorry for the trouble.", { muted: true })}`,
      })
    : emailLayout({
        heading: "Your appeal was not upheld",
        badge: { text: "Appeal reviewed", tone: "warning" },
        preheader: `The no-show at ${salonName} stands.`,
        body: `${greeting(customerName)}
          ${paragraph(
            `We reviewed your appeal about the no-show at ${strong(safe(salonName))}. The no-show stands, so the deposit stays forfeited.`,
          )}
          ${reasonBox(outcome.note, "neutral", "Our note")}
          ${paragraph("If something is still not right, reply to this email.", { muted: true, small: true })}`,
      });

/* ------------------------------------------------------------ owner money */

/** A payout to a salon was sent (PAID) or bounced (FAILED). */
export const getPayoutUpdateTemplate = (
  ownerName: string,
  salonName: string,
  payout: {
    paid: boolean;
    amount: string;
    method?: string | null;
    reference?: string | null;
    failureReason?: string | null;
    /** "bKash ••• 4821", from the payout's destination snapshot. */
    destination?: string | null;
    /** The owner's payout settings page, linked from a failure. */
    settingsUrl?: string;
  }
) => {
  const method = payout.method ? (payout.method === "BKASH" ? "bKash" : "Bank transfer") : "";
  return payout.paid
    ? emailLayout({
        heading: "Your payout is on its way",
        badge: { text: "Payout sent", tone: "success" },
        preheader: `${payout.amount} was sent${payout.destination ? ` to ${payout.destination}` : ""}.`,
        body: `${greeting(ownerName)}
          ${paragraph("We have sent your payout.")}
          ${amountCard("Amount sent", safe(payout.amount), { tone: "success" })}
          ${detailsTable([
            ["Sent to", safe(payout.destination ?? salonName)],
            ["Method", safe(method)],
            ["Reference", payout.reference ? safe(payout.reference) : "", { mono: true }],
          ])}
          ${paragraph("The bookings behind it are on your Earnings page.", { muted: true, small: true })}`,
      })
    : emailLayout({
        heading: "Your payout did not go through",
        badge: { text: "Payout failed", tone: "danger" },
        preheader: `Our transfer of ${payout.amount} did not go through. The money is back in your balance.`,
        body: `${greeting(ownerName)}
          ${paragraph(
            `Our transfer of ${strong(safe(payout.amount))} to ${safe(payout.destination ?? salonName)} did not go through.`,
          )}
          ${reasonBox(payout.failureReason, "danger")}
          ${callout(
            "Nothing is lost: the money is back in your balance and will be sent with your next payout.",
            "info",
          )}
          ${
            payout.settingsUrl
              ? `${paragraph("If your payout account details are wrong, please fix them.")}${button(
                  payout.settingsUrl,
                  "Fix payout account",
                )}`
              : paragraph("Please check your payout details.")
          }`,
      });
};

/** The weekly batch raised a payout for this business. */
export const getPayoutPreparedTemplate = (notice: {
  ownerName: string;
  amount: string;
  destination: string | null;
  expectedBy: string;
}) =>
  emailLayout({
    heading: "Your payout is being prepared",
    badge: { text: "Payout in progress", tone: "info" },
    preheader: `${notice.amount} expected by ${notice.expectedBy}.`,
    body: `${greeting(notice.ownerName)}
      ${paragraph("Your weekly payout is being prepared.")}
      ${amountCard("Payout amount", safe(notice.amount))}
      ${detailsTable([
        ["Sending to", safe(notice.destination)],
        ["Expected by", safe(notice.expectedBy), { strong: true }],
      ])}
      ${paragraph("We will email you again with the transfer reference once it is sent.", { muted: true, small: true })}`,
  });

/** The weekly batch's summary for Finance. */
export const getPayoutBatchSummaryTemplate = (summary: {
  week: string;
  count: number;
  total: string;
  skipped: { reason: string; count: number }[];
  url: string;
}) =>
  emailLayout({
    heading: "Weekly payouts raised",
    badge: { text: "Finance", tone: "brand" },
    preheader: `${summary.count} payout(s), ${summary.total} in total, waiting for approval.`,
    body: `${paragraph(`The payout batch for the week of ${strong(safe(summary.week))} ran.`)}
      ${detailsTable([
        ["Payouts raised", String(summary.count)],
        ["Total", safe(summary.total), { strong: true }],
        ["Status", badge("Waiting for approval", "warning")],
      ])}
      ${
        summary.skipped.length
          ? `${subheading("Skipped")}${detailsTable(summary.skipped.map((s) => [s.reason, String(s.count)] as DetailRow))}`
          : ""
      }
      ${button(summary.url, "Open payouts")}`,
  });

/**
 * Sent to the owner's sign-in email and the business email when a payout
 * account is added. A hijacked account redirecting payouts is the attack this
 * warns about, so it goes to every address we have.
 */
export const getPayoutAccountAddedTemplate = (notice: {
  ownerName: string;
  account: string;
  cooldownHours: number | null;
  contactUrl: string;
}) =>
  emailLayout({
    heading: "A payout account was added",
    badge: { text: "Security notice", tone: "warning" },
    preheader: `${notice.account} was added to your ${SITE_NAME} business.`,
    body: `${greeting(notice.ownerName)}
      ${paragraph(`A new payout account was added to your ${SITE_NAME} business.`)}
      ${detailsTable([["New payout account", safe(notice.account), { strong: true }]])}
      ${paragraph(
        `Our finance team checks every new account before money is sent to it.${
          notice.cooldownHours
            ? ` Payouts keep going to your current account for at least ${notice.cooldownHours} hours.`
            : ""
        }`,
      )}
      ${callout(
        `If this wasn't you, ${textLink(notice.contactUrl, "contact us")} straight away and change your password - someone may be trying to redirect your payouts.`,
        "danger",
        "Wasn't you?",
      )}`,
    footerNote: "This security notice goes to every email address on your business.",
  });

/** Finance verified or rejected a payout account. */
export const getPayoutAccountDecisionTemplate = (notice: {
  ownerName: string;
  account: string;
  verified: boolean;
  reason?: string | null;
  settingsUrl: string;
}) =>
  notice.verified
    ? emailLayout({
        heading: "Payout account verified",
        badge: { text: "Verified", tone: "success" },
        preheader: `Future payouts go to ${notice.account}.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`Your payout account ${strong(safe(notice.account))} is verified. Future payouts go to it.`)}`,
      })
    : emailLayout({
        heading: "Payout account not approved",
        badge: { text: "Not approved", tone: "danger" },
        preheader: `We could not verify ${notice.account}.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`We could not verify your payout account ${strong(safe(notice.account))}.`)}
          ${reasonBox(notice.reason, "danger")}
          ${paragraph("You can add the account again with the details corrected.")}
          ${button(notice.settingsUrl, "Add the account again")}`,
      });

/** Finance verified or rejected the business's KYC details. */
export const getKycDecisionTemplate = (notice: {
  ownerName: string;
  verified: boolean;
  reason?: string | null;
  settingsUrl: string;
}) =>
  notice.verified
    ? emailLayout({
        heading: "Business details verified",
        badge: { text: "Verified", tone: "success" },
        preheader: "Your legal name, trade licence and tax numbers are verified.",
        body: `${greeting(notice.ownerName)}
          ${paragraph("Your business details (legal name, trade licence and tax numbers) are verified.")}`,
      })
    : emailLayout({
        heading: "Business details need changes",
        badge: { text: "Action needed", tone: "warning" },
        preheader: "We could not verify your business details.",
        body: `${greeting(notice.ownerName)}
          ${paragraph("We could not verify your business details.")}
          ${reasonBox(notice.reason, "warning")}
          ${paragraph("Please update them and submit again.")}
          ${button(notice.settingsUrl, "Update business details")}`,
      });

/** dues.watch and dues payments: reminder, pause warning, paused, resumed. */
export const getDuesNoticeTemplate = (notice: {
  ownerName: string;
  kind: "reminder" | "warning" | "paused" | "resumed";
  amount: string;
  pauseDate?: string | null;
  url: string;
}) => {
  const heading = {
    reminder: "You have dues to pay",
    warning: "Online bookings pause in 3 days",
    paused: "Online bookings are paused",
    resumed: "Online bookings resumed",
  }[notice.kind];
  const tone: Tone = { reminder: "info", warning: "warning", paused: "danger", resumed: "success" }[
    notice.kind
  ] as Tone;
  const label = {
    reminder: "Dues reminder",
    warning: "Action needed",
    paused: "Bookings paused",
    resumed: "All clear",
  }[notice.kind];
  const amount = strong(safe(notice.amount));
  const body = {
    reminder: paragraph(`Your business owes ${amount} in fees. You can clear it with bKash in two taps.`),
    warning: `${paragraph(
      `Your business owes ${amount}. Unless it is paid${
        notice.pauseDate ? ` by ${strong(safe(notice.pauseDate))}` : ""
      }, your salons stop taking new online bookings.`,
    )}${callout("Walk-ins and existing bookings are not affected.", "neutral")}`,
    paused: `${paragraph(
      `Your business owes ${amount}, so your salons are no longer taking new online bookings. Bookings resume as soon as the dues are paid.`,
    )}${callout("Walk-ins and existing bookings are not affected.", "neutral")}`,
    resumed: paragraph("Thank you - your dues are cleared and your salons are taking online bookings again."),
  }[notice.kind];
  return emailLayout({
    heading,
    badge: { text: label, tone },
    preheader:
      notice.kind === "resumed" ? "Your salons are taking online bookings again." : `Amount due: ${notice.amount}.`,
    body: `${greeting(notice.ownerName)}
      ${notice.kind === "resumed" ? "" : amountCard("Amount due", safe(notice.amount), { tone })}
      ${body}
      ${button(notice.url, notice.kind === "resumed" ? "Open Money" : "Pay dues")}`,
  });
};

/* ------------------------------------------------------------ back office */

/** Another admin asked for a second pair of eyes on a money move. */
export const getApprovalRequestTemplate = (requesterName: string, summary: string, reason: string, url: string) =>
  emailLayout({
    heading: "Approval needed",
    badge: { text: "Four-eyes check", tone: "warning" },
    preheader: `${requesterName} asked for approval: ${summary}`,
    body: `${paragraph(`${strong(safe(requesterName))} asked for your approval:`)}
      ${detailsTable([
        ["Request", safe(summary), { strong: true }],
        ["Reason", safe(reason)],
      ])}
      ${button(url, "Review in the back office")}
      ${paragraph("The request expires in 24 hours.", { muted: true, small: true })}`,
  });

/**
 * An invitation to join the back office as an admin or an area agent. The
 * link carries the only copy of the token; accepting needs a signed-in,
 * verified account on this same address.
 */
export const getAdminInvitationTemplate = (invite: {
  name?: string | null;
  inviterName: string;
  roleLabel: string;
  link: string;
  expiresAt: Date;
}) =>
  emailLayout({
    heading: `You are invited to the ${SITE_NAME} team`,
    badge: { text: "Invitation", tone: "brand" },
    preheader: `${invite.inviterName} invited you to join ${SITE_NAME} as ${invite.roleLabel}.`,
    body: `${greeting(invite.name || "there")}
      ${paragraph(
        `${strong(safe(invite.inviterName))} invited you to join ${SITE_NAME} as ${strong(safe(invite.roleLabel))}.`,
      )}
      ${button(invite.link, "Accept the invitation")}
      ${bulletList([
        "Sign in (or create an account) with this email address, then accept.",
        "You will set up an authenticator app before you can use the console.",
      ])}
      ${callout(`This link expires on <strong>${invite.expiresAt.toUTCString()}</strong>.`, "warning")}
      ${fallbackLink(invite.link)}`,
    footerNote: "Didn't expect this invitation? You can ignore this email.",
  });

/** Sent to the affected admin and every SUPER_ADMIN on a team change. */
export const getAdminTeamChangeTemplate = (notice: {
  heading: string;
  summary: string;
  actorName: string;
  reason?: string | null;
}) =>
  emailLayout({
    heading: escapeHtml(notice.heading),
    badge: { text: "Team change", tone: "info" },
    preheader: notice.summary,
    body: `${paragraph(safe(notice.summary))}
      ${detailsTable([
        ["Changed by", safe(notice.actorName), { strong: true }],
        ["Reason", safe(notice.reason)],
      ])}
      ${callout("If you did not expect this change, contact another super admin at once.", "warning")}`,
  });

/** `system.watch`: the alerts that just started or stopped, in one email. */
export const getSystemAlertTemplate = (notice: {
  firing: Array<{ label: string; detail: string }>;
  resolved: Array<{ label: string; detail: string }>;
  url: string;
}) => {
  const list = (items: Array<{ label: string; detail: string }>) =>
    bulletList(items.map((i) => `${strong(safe(i.label))} - ${safe(i.detail)}`));
  return emailLayout({
    heading: notice.firing.length ? "System alert" : "System alert resolved",
    badge: notice.firing.length ? { text: "Alert firing", tone: "danger" } : { text: "Resolved", tone: "success" },
    preheader: notice.firing.length
      ? `${notice.firing.length} check(s) started failing.`
      : `${notice.resolved.length} check(s) are healthy again.`,
    body: `${notice.firing.length ? `${subheading("Started failing")}${list(notice.firing)}` : ""}
      ${notice.resolved.length ? `${subheading("Healthy again")}${list(notice.resolved)}` : ""}
      ${button(notice.url, "Open System health")}`,
    footerNote:
      'You get these because "Email me alerts" is on for your admin account. One email per alert every 6 hours at most.',
  });
};

/** `admin.digest`: yesterday at a glance, once a day after 08:00 Dhaka. */
export const getAdminDigestTemplate = (digest: {
  day: string;
  kpis: Array<{ label: string; value: string }>;
  inbox: Array<{ label: string; count: number }>;
  alerts: Array<{ label: string; since: string }>;
  url: string;
}) =>
  emailLayout({
    heading: `Daily digest - ${escapeHtml(digest.day)}`,
    badge: { text: "Daily digest", tone: "brand" },
    preheader: `${digest.inbox.length ? `${digest.inbox.reduce((n, i) => n + i.count, 0)} item(s) need attention` : "Nothing waiting"}${
      digest.alerts.length ? ` · ${digest.alerts.length} alert(s) firing` : ""
    }.`,
    body: `${subheading("Yesterday")}
      ${detailsTable(digest.kpis.map((k) => [k.label, safe(k.value), { strong: true }] as DetailRow))}
      ${subheading("Needs attention")}
      ${
        digest.inbox.length
          ? detailsTable(digest.inbox.map((i) => [i.label, String(i.count), { strong: true }] as DetailRow))
          : callout("Nothing waiting.", "success")
      }
      ${subheading("Alerts firing")}
      ${
        digest.alerts.length
          ? detailsTable(digest.alerts.map((a) => [a.label, `since ${safe(a.since)}`] as DetailRow))
          : callout("None. All checks are healthy.", "success")
      }
      ${button(digest.url, "Open the back office")}`,
  });

/** An admin's reply on a support ticket. The subject carries `[#<number>]`. */
export const getSupportReplyTemplate = (reply: { name: string; number: number; subject: string; body: string }) =>
  emailLayout({
    heading: `Re: ${escapeHtml(reply.subject)}`,
    badge: { text: `Ticket #${reply.number}`, tone: "info" },
    preheader: reply.body.replace(/\s+/g, " ").slice(0, 140),
    body: `${greeting(reply.name)}
      ${paragraph(escapeMultiline(reply.body))}
      ${divider()}
      ${paragraph(`Ticket #${reply.number}. Reply to this email to answer us - your reply goes straight to our support team.`, {
        muted: true,
        small: true,
      })}`,
  });

/* ---------------------------------------------------------- salons, team */

/** To a salon owner when an admin approves, rejects, suspends or reactivates a salon. */
export const getSalonStatusTemplate = (notice: {
  kind: "approved" | "rejected" | "suspended" | "reactivated";
  ownerName: string;
  salonName: string;
  reason?: string | null;
  fixHint?: string | null;
  link: string;
  contactUrl: string;
}) => {
  const salon = strong(safe(notice.salonName));
  switch (notice.kind) {
    case "approved":
      return emailLayout({
        heading: `Your salon is live on ${SITE_NAME}`,
        badge: { text: "Approved", tone: "success" },
        preheader: `${notice.salonName} is approved and customers can now book it.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`Good news: ${salon} is approved and customers can now find and book it.`)}
          ${button(notice.link, "See your salon")}`,
      });
    case "rejected":
      return emailLayout({
        heading: "Your salon was not approved",
        badge: { text: "Changes needed", tone: "warning" },
        preheader: `We could not approve ${notice.salonName} yet.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`We could not approve ${salon} yet.`)}
          ${reasonBox(notice.reason, "warning")}
          ${reasonBox(notice.fixHint, "info", "What to fix")}
          ${paragraph("Update the details and save; the salon goes back into our review queue.")}
          ${button(notice.link, "Fix and resubmit")}
          ${contactLine(notice.contactUrl)}`,
      });
    case "suspended":
      return emailLayout({
        heading: "Your salon is suspended",
        badge: { text: "Suspended", tone: "danger" },
        preheader: `${notice.salonName} is suspended and cannot take bookings.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`We have suspended ${salon}. While it is suspended customers cannot find or book it.`)}
          ${reasonBox(notice.reason, "danger")}
          ${contactLine(notice.contactUrl)}`,
      });
    default:
      return emailLayout({
        heading: "Your salon is live again",
        badge: { text: "Reactivated", tone: "success" },
        preheader: `${notice.salonName} is active again.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`${salon} is active again and customers can find and book it.`)}
          ${button(notice.link, "See your salon")}`,
      });
  }
};

/** To an applicant when their salon-owner application is decided. */
export const getOwnerApplicationDecisionTemplate = (notice: {
  approved: boolean;
  name: string;
  businessName: string;
  reason?: string | null;
  link: string;
  contactUrl: string;
}) =>
  notice.approved
    ? emailLayout({
        heading: `You are now a salon owner on ${SITE_NAME}`,
        badge: { text: "Application approved", tone: "success" },
        preheader: `Your application for ${notice.businessName} is approved.`,
        body: `${greeting(notice.name)}
          ${paragraph(`Your application for ${strong(safe(notice.businessName))} is approved. Welcome aboard!`)}
          ${subheading("Next steps")}
          ${bulletList([
            "Sign out and back in so your new owner tools appear.",
            "Add your salon from the dashboard.",
            "We review each salon before it goes live - usually quickly.",
          ])}
          ${button(notice.link, "Add your salon")}`,
      })
    : emailLayout({
        heading: "Your salon owner application was not approved",
        badge: { text: "Not approved", tone: "danger" },
        preheader: `We could not approve your application for ${notice.businessName}.`,
        body: `${greeting(notice.name)}
          ${paragraph(`We could not approve your application for ${strong(safe(notice.businessName))}.`)}
          ${reasonBox(notice.reason, "danger")}
          ${paragraph("You can correct the details and apply again.")}
          ${button(notice.link, "Apply again")}
          ${contactLine(notice.contactUrl)}`,
      });

/**
 * A moderator hid the customer's review. Says why by reason code only - never
 * who reported it.
 */
export const getReviewHiddenTemplate = (notice: {
  name: string;
  salonName: string;
  reason: string;
  contactUrl: string;
}) =>
  emailLayout({
    heading: "Your review has been hidden",
    badge: { text: "Review moderation", tone: "warning" },
    preheader: `Your review of ${notice.salonName} no longer appears on the salon's page.`,
    body: `${greeting(notice.name)}
      ${paragraph(
        `We have hidden your review of ${strong(safe(notice.salonName))} because it did not meet our review guidelines. It no longer appears on the salon's page or counts toward its rating.`,
      )}
      ${reasonBox(notice.reason, "warning")}
      ${contactLine(notice.contactUrl)}`,
  });

/** The salon answered a customer's review in public. */
export const getReviewReplyTemplate = (notice: {
  name: string;
  salonName: string;
  reply: string;
  salonUrl: string;
}) =>
  emailLayout({
    heading: "The salon replied to your review",
    badge: { text: "New reply", tone: "brand" },
    preheader: `${notice.salonName}: ${notice.reply.replace(/\s+/g, " ").slice(0, 120)}`,
    body: `${greeting(notice.name)}
      ${paragraph(`${strong(safe(notice.salonName))} replied to your review:`)}
      ${quote(escapeMultiline(notice.reply))}
      ${button(notice.salonUrl, "See it on the salon's page")}`,
  });

const BRANCH_ROLE_LABEL: Record<string, string> = {
  MANAGER: "a branch manager",
  RECEPTIONIST: "a receptionist",
  STYLIST: "a stylist",
};

export const branchRoleLabel = (role: string) => BRANCH_ROLE_LABEL[role] ?? role.toLowerCase();

export const getTeamInvitationTemplate = (invite: {
  name?: string | null;
  inviterName: string;
  salonName: string;
  role: string;
  link: string;
  expiresAt: Date;
}) =>
  emailLayout({
    heading: `Join ${escapeHtml(invite.salonName)} on ${SITE_NAME}`,
    badge: { text: "Team invitation", tone: "brand" },
    preheader: `${invite.inviterName} invited you to work at ${invite.salonName} as ${branchRoleLabel(invite.role)}.`,
    body: `${greeting(invite.name || "there")}
      ${paragraph(
        `${strong(safe(invite.inviterName))} invited you to work at ${strong(safe(invite.salonName))} as ${strong(
          safe(branchRoleLabel(invite.role)),
        )}.`,
      )}
      ${button(invite.link, "Accept the invitation")}
      ${bulletList([
        "Sign in (or create an account) with this email address, then accept.",
        "You will only see this branch's work.",
      ])}
      ${callout(`This link expires on <strong>${invite.expiresAt.toUTCString()}</strong>.`, "warning")}
      ${fallbackLink(invite.link)}`,
    footerNote: "Didn't expect this invitation? You can ignore this email.",
  });

export const getTeamJoinedTemplate = (notice: {
  ownerName: string;
  memberName: string;
  memberEmail: string;
  salonName: string;
  role: string;
}) =>
  emailLayout({
    heading: `${escapeHtml(notice.memberName)} joined ${escapeHtml(notice.salonName)}`,
    badge: { text: "Team update", tone: "success" },
    preheader: `${notice.memberName} accepted your invitation.`,
    body: `${greeting(notice.ownerName)}
      ${paragraph(`${strong(safe(notice.memberName))} accepted the invitation and joined your team.`)}
      ${detailsTable([
        ["Name", safe(notice.memberName)],
        ["Email", safe(notice.memberEmail)],
        ["Branch", safe(notice.salonName)],
        ["Role", safe(branchRoleLabel(notice.role))],
      ])}
      ${paragraph("You can change their role or remove them from the Team page at any time.", { muted: true, small: true })}`,
  });

/* ----------------------------------------------------------- home service */

/** To a salon owner when an admin decides a branch's Home Service or one of its experts. */
export const getHomeServiceDecisionTemplate = (notice: {
  kind: "branch_approved" | "branch_rejected" | "branch_suspended" | "expert_verified" | "expert_rejected";
  ownerName: string;
  salonName: string;
  expertName?: string | null;
  reason?: string | null;
  link: string;
  contactUrl: string;
}) => {
  const salon = strong(safe(notice.salonName));
  const expert = strong(safe(notice.expertName ?? "Your expert"));
  switch (notice.kind) {
    case "branch_approved":
      return emailLayout({
        heading: "Home Service is live",
        badge: { text: "Approved", tone: "success" },
        preheader: `Customers can now book home visits from ${notice.salonName}.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`Home Service at ${salon} is approved. Customers can now book your verified experts for home visits.`)}
          ${button(notice.link, "Open Home Service")}`,
      });
    case "branch_rejected":
      return emailLayout({
        heading: "Home Service was not approved",
        badge: { text: "Changes needed", tone: "warning" },
        preheader: `We could not approve Home Service at ${notice.salonName} yet.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`We could not approve Home Service at ${salon} yet.`)}
          ${reasonBox(notice.reason, "warning")}
          ${paragraph("Fix what is listed above and turn Home Service on again; it comes back to our review queue.")}
          ${button(notice.link, "Fix and turn on")}
          ${contactLine(notice.contactUrl)}`,
      });
    case "branch_suspended":
      return emailLayout({
        heading: "Home Service is suspended",
        badge: { text: "Suspended", tone: "danger" },
        preheader: `Home Service at ${notice.salonName} is suspended.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(
            `We have suspended Home Service at ${salon}. While it is suspended customers cannot book home visits from this branch.`,
          )}
          ${reasonBox(notice.reason, "danger")}
          ${contactLine(notice.contactUrl)}`,
      });
    case "expert_verified":
      return emailLayout({
        heading: "Home expert verified",
        badge: { text: "Verified", tone: "success" },
        preheader: `${notice.expertName ?? "Your expert"} can now take home visits.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`${expert} at ${salon} is verified and can now take home visits for the services linked to them.`)}
          ${button(notice.link, "Open Home Service")}`,
      });
    default:
      return emailLayout({
        heading: "Home expert not verified",
        badge: { text: "Not verified", tone: "danger" },
        preheader: `We could not verify ${notice.expertName ?? "your expert"}.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`We could not verify ${expert} at ${salon}.`)}
          ${reasonBox(notice.reason, "danger")}
          ${paragraph("Update their documents and submit them again.")}
          ${button(notice.link, "Update documents")}
          ${contactLine(notice.contactUrl)}`,
      });
  }
};

/**
 * Every customer email about a home visit: confirmation (with the start code
 * and the policy they accepted), reminders, the receipt, cancellations with
 * the refund, a new expert, a no-show and an appeal decision. Every value is
 * plain text and escaped here; `lines` are paragraphs.
 */
export const getHomeVisitTemplate = (notice: {
  heading: string;
  name: string;
  lines: string[];
  rows?: [label: string, value: string][];
  /** One value shown large (the start code). */
  highlight?: { label: string; value: string; note?: string } | null;
  /** The cancellation policy text the customer ticked, verbatim. */
  disclaimer?: string | null;
  cta?: { label: string; url: string } | null;
  footnote?: string | null;
}) =>
  emailLayout({
    heading: escapeHtml(notice.heading),
    badge: { text: "Home Service", tone: "brand" },
    preheader: notice.lines[0] ?? notice.heading,
    body: `${greeting(notice.name)}
      ${notice.lines.map((l) => paragraph(escapeHtml(l))).join("")}
      ${
        notice.highlight
          ? codeCard({
              label: notice.highlight.label,
              code: notice.highlight.value,
              note: notice.highlight.note,
              size: "md",
            })
          : ""
      }
      ${notice.rows?.length ? detailsTable(notice.rows.map(([label, value]) => [label, safe(value)] as DetailRow), { title: "Visit details" }) : ""}
      ${
        notice.disclaimer?.trim()
          ? callout(escapeMultiline(notice.disclaimer.trim()), "neutral", "The cancellation policy you accepted")
          : ""
      }
      ${notice.cta ? button(notice.cta.url, notice.cta.label) : ""}
      ${notice.footnote ? paragraph(escapeHtml(notice.footnote), { muted: true, small: true }) : ""}`,
  });

/* ------------------------------------------------------------- referrals */

/** The reward terms every referral email states; every figure is the reward's own snapshot. */
type RewardTermsText = {
  /** "5" or "5.5", no % sign. */
  percent: string;
  /** "৳300", or null for no cap. */
  cap: string | null;
  /** "৳500", or null for no minimum. */
  minOrder: string | null;
  /** "salon and home bookings" | "salon bookings" | "home visits". */
  scopeText: string;
  /** "19 Dec 2026" (Asia/Dhaka). */
  expiresOn: string;
};

const rewardTermsRows = (t: RewardTermsText) =>
  detailsTable(
    [
      ["Discount", `${safe(t.percent)}% off`, { strong: true }],
      ["Up to", safe(t.cap ?? "No limit")],
      ["Minimum order", safe(t.minOrder)],
      ["Use it on", safe(t.scopeText)],
      ["Use it by", safe(t.expiresOn)],
    ],
    { title: "Reward terms" },
  );

/** To a new customer who signed up with a friend's code, once their email is verified. */
export const getReferralWelcomeTemplate = (
  notice: RewardTermsText & { name: string; friendName: string | null; ctaUrl: string },
) =>
  emailLayout({
    heading: `Your ${escapeHtml(notice.percent)}% welcome reward is ready`,
    badge: { text: "Welcome reward", tone: "brand" },
    preheader: `${notice.percent}% off your first booking - applied automatically, no code needed.`,
    body: `${greeting(notice.name)}
      ${paragraph(
        `${notice.friendName ? `Thanks for joining ${SITE_NAME} with ${safe(notice.friendName)}'s invite. ` : ""}You get ${strong(
          `${safe(notice.percent)}% off your first booking`,
        )}. It is applied for you when you book; there is no code to type.`,
      )}
      ${amountCard("Your reward", `${safe(notice.percent)}% off`, { tone: "brand", note: `Use it by ${safe(notice.expiresOn)}` })}
      ${rewardTermsRows(notice)}
      ${button(notice.ctaUrl, "Find a salon")}
      ${paragraph("One reward per booking. It works on your first booking only.", { muted: true, small: true })}`,
  });

/**
 * To a referrer when their friend's first booking earns them a reward, or
 * (`fromTeam`) to a customer an admin granted a reward to.
 */
export const getReferralEarnedTemplate = (
  notice: RewardTermsText & { name: string; friendName: string; ctaUrl: string; fromTeam?: boolean },
) =>
  notice.fromTeam
    ? emailLayout({
        heading: `You have a ${escapeHtml(notice.percent)}% reward`,
        badge: { text: "Reward", tone: "brand" },
        preheader: `A ${notice.percent}% reward from the ${SITE_NAME} team - applied automatically.`,
        body: `${greeting(notice.name)}
          ${paragraph(
            `From the ${SITE_NAME} team: you get ${strong(`${safe(notice.percent)}% off`)} one of your bookings. It is applied for you when you book.`,
          )}
          ${amountCard("Your reward", `${safe(notice.percent)}% off`, { tone: "brand", note: `Use it by ${safe(notice.expiresOn)}` })}
          ${rewardTermsRows(notice)}
          ${button(notice.ctaUrl, "See your rewards")}`,
      })
    : emailLayout({
        heading: `You earned a ${escapeHtml(notice.percent)}% reward`,
        badge: { text: "Referral reward", tone: "success" },
        preheader: `${notice.friendName} completed their first booking - you earned ${notice.percent}% off.`,
        body: `${greeting(notice.name)}
          ${paragraph(
            `${strong(safe(notice.friendName))} completed their first booking on ${SITE_NAME}, so you get ${strong(
              `${safe(notice.percent)}% off`,
            )} one of your bookings. It is applied for you when you book.`,
          )}
          ${amountCard("Your reward", `${safe(notice.percent)}% off`, { tone: "success", note: `Use it by ${safe(notice.expiresOn)}` })}
          ${rewardTermsRows(notice)}
          ${button(notice.ctaUrl, "See your rewards")}
          ${paragraph("Keep inviting friends: every friend's first booking earns you another reward.", { muted: true, small: true })}`,
      });

/** A few days before an unused reward runs out. */
export const getReferralExpiringTemplate = (notice: RewardTermsText & { name: string; ctaUrl: string }) =>
  emailLayout({
    heading: `Your ${escapeHtml(notice.percent)}% reward expires on ${escapeHtml(notice.expiresOn)}`,
    badge: { text: "Expiring soon", tone: "warning" },
    preheader: `Book before ${notice.expiresOn} to use your ${notice.percent}% off.`,
    body: `${greeting(notice.name)}
      ${paragraph(
        `You still have ${strong(`${safe(notice.percent)}% off`)} waiting on ${SITE_NAME}. Book before ${strong(
          safe(notice.expiresOn),
        )} and it is applied for you.`,
      )}
      ${rewardTermsRows(notice)}
      ${button(notice.ctaUrl, "Book now")}`,
  });

/* ---------------------------------------------------------------- generic */

/**
 * A plain notice in the branded layout: the default email for notifications
 * that have no template of their own (`notify`), and small one-off notices.
 * `paragraphs` are trusted HTML - escape what a person typed.
 */
export const getSimpleNoticeTemplate = (notice: {
  name: string;
  heading: string;
  paragraphs: string[];
  cta?: { label: string; url: string } | null;
  badge?: { text: string; tone?: Tone };
  preheader?: string;
  footerNote?: string;
}) =>
  emailLayout({
    heading: escapeHtml(notice.heading),
    badge: notice.badge,
    preheader: notice.preheader,
    body: `${greeting(notice.name)}
      ${notice.paragraphs.map((p) => paragraph(p)).join("")}
      ${notice.cta ? button(notice.cta.url, notice.cta.label) : ""}`,
    footerNote: notice.footerNote,
  });
