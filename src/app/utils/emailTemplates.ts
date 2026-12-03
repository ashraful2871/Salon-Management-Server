import { SITE_NAME } from "./brand";
import {
  amountCard,
  badge,
  bulletList,
  button,
  callout,
  codeCard,
  dataTable,
  DetailRow,
  detailsTable,
  divider,
  emailLayout,
  escapeHtml,
  escapeMultiline,
  fallbackLink,
  greeting,
  lead,
  paragraph,
  quote,
  siteLink,
  splitCard,
  strong,
  subheading,
  textLink,
} from "./email/layout";

/**
 * Every email the API sends, each one a function that returns a complete HTML
 * document. They are all built from the blocks in `email/layout.ts`, so every
 * mail carries the same logo, type and footer.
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

/** "If you believe this is a mistake, contact our support team." */
const contactLine = (contactUrl: string) =>
  paragraph(`If you believe this is a mistake, please ${textLink(contactUrl, "contact our support team")}.`, {
    muted: true,
    small: true,
  });

/** A "Reason" panel, or nothing when there is no reason. */
const reasonBox = (reason: string | null | undefined, title = "Reason") =>
  reason?.trim() ? callout(escapeMultiline(reason.trim()), "neutral", title) : "";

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

  // What the customer gives at the counter, above the details.
  const cells: Parameters<typeof splitCard>[0] = [];
  if (serialNumber != null) cells.push({ label: "Serial number", value: `#${serialNumber}`, sub: serialQueue });
  if (token) cells.push({ label: "Booking token", value: safe(token), code: true });

  return emailLayout({
    heading: `You're booked at ${safe(salonName)}`,
    preheader: `${serviceName} on ${date} at ${time}.${token ? ` Your booking token is ${token}.` : ""}`,
    body: `${lead(`${safe(date)} at ${safe(time)}`)}
      ${greeting(customerName)}
      ${paragraph(
        `Your booking for ${strong(safe(serviceName))} is confirmed.${
          token ? " Please show your booking token at the counter when you arrive." : ""
        }`,
      )}
      ${
        cells.length
          ? splitCard(
              cells,
              serialNumber != null
                ? "Your serial number is your place in the queue for this service and counter."
                : undefined,
            )
          : ""
      }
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
      ${button(siteLink(BOOKINGS_PATH), "View booking")}
      ${subheading("Need to make a change?")}
      ${paragraph(
        "You can reschedule or cancel from My bookings. If you can't make it, please cancel as early as possible so the salon can offer the time to someone else.",
      )}`,
    footerNote: `You're receiving this email because you made a booking on ${SITE_NAME}.`,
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
    heading: `New booking: ${safe(booking.serviceName)}`,
    preheader: `${booking.customerName} booked ${booking.serviceName} for ${booking.date} at ${booking.time}.`,
    body: `${lead(`${safe(booking.date)} at ${safe(booking.time)}`)}
      ${greeting(booking.ownerName)}
      ${paragraph(
        `${strong(safe(booking.customerName))} has booked ${safe(booking.serviceName)} at ${safe(booking.salonName)}.`,
      )}
      ${splitCard([
        { label: "Serial number", value: booking.serialNumber ? `#${booking.serialNumber}` : "&mdash;" },
        { label: "Booking token", value: booking.token ? safe(booking.token) : "&mdash;", code: !!booking.token },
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
    footerNote: `You're receiving this because booking emails are on for ${safe(
      booking.salonName,
    )}. You can change this in Settings &gt; Notifications.`,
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
    preheader: `${reminder.serviceName} at ${reminder.salonName}, ${reminder.date} at ${reminder.time}.`,
    body: `${lead(`${safe(reminder.date)} at ${safe(reminder.time)}`)}
      ${greeting(reminder.customerName)}
      ${paragraph(
        `This is a reminder of your ${strong(safe(reminder.serviceName))} appointment at ${strong(safe(reminder.salonName))}.`,
      )}
      ${
        reminder.token
          ? codeCard({
              label: "Booking token",
              code: reminder.token,
              note: "Show this at the counter when you arrive.",
              size: "md",
            })
          : ""
      }
      ${detailsTable(
        [
          ["Date", safe(reminder.date)],
          ["Time", safe(reminder.time)],
          ["Serial number", reminder.serialNumber ? `#${reminder.serialNumber}` : ""],
          ["Pay at the salon", safe(reminder.dueAtSalon), { strong: true }],
          ["Address", safe(reminder.salonAddress)],
          ["Phone", safe(reminder.salonPhone)],
        ],
        { title: "Appointment details" },
      )}
      ${callout(reminder.cancellation, "neutral", "Cancellation")}
      ${button(reminder.manageUrl, "Manage booking")}`,
    footerNote: `You're receiving this email because you have an upcoming booking on ${SITE_NAME}.`,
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
    heading: "Your booking has a new time",
    preheader: `${notice.salonName} moved your ${notice.serviceName} to ${notice.to}.`,
    body: `${lead(safe(notice.to))}
      ${greeting(notice.name)}
      ${paragraph(
        `${strong(safe(notice.salonName))} has moved your booking${
          notice.token ? ` ${safe(notice.token)}` : ""
        } for ${safe(notice.serviceName)}.`,
      )}
      ${detailsTable([
        ["Previous time", `<span style="text-decoration:line-through;">${safe(notice.from)}</span>`],
        ["New time", safe(notice.to), { strong: true }],
      ])}
      ${paragraph(
        "Your deposit and price stay the same. If the new time doesn't work for you, contact the salon or cancel from My bookings.",
      )}
      ${button(siteLink(BOOKINGS_PATH), "View booking")}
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
    heading: notice.audience === "customer" ? "Your booking has been cancelled" : "A booking has been cancelled",
    preheader: `${notice.serviceName} at ${notice.salonName} on ${notice.when} has been cancelled.`,
    body: `${lead(`${safe(notice.serviceName)} &middot; ${safe(notice.when)}`)}
      ${greeting(notice.name)}
      ${paragraph(
        notice.audience === "customer"
          ? `${SITE_NAME} has cancelled your booking${notice.token ? ` ${safe(notice.token)}` : ""} for ${safe(
              notice.serviceName,
            )} at ${safe(notice.salonName)} on ${safe(notice.when)}.`
          : `${SITE_NAME} has cancelled booking${notice.token ? ` ${safe(notice.token)}` : ""} for ${safe(
              notice.serviceName,
            )} on ${safe(notice.when)} on the customer's behalf.`,
      )}
      ${reasonBox(notice.reason)}
      ${
        notice.audience === "customer"
          ? notice.refund
            ? amountCard("Refunded to your wallet", safe(notice.refund), { note: "Your full deposit has been returned." })
            : ""
          : paragraph("The time slot is open again, and nothing is deducted from your earnings.")
      }
      ${contactLine(notice.contactUrl)}`,
  });

/* ---------------------------------------------------------------- account */

export const getPasswordResetTemplate = (userName: string, resetUrl: string, expiresInMinutes: number) =>
  emailLayout({
    heading: "Reset your password",
    preheader: `Use this link to choose a new password. It expires in ${expiresInMinutes} minutes.`,
    body: `${greeting(userName)}
      ${paragraph(
        `We received a request to reset the password for your ${SITE_NAME} account. Use the button below to choose a new one.`,
      )}
      ${button(resetUrl, "Reset password")}
      ${paragraph(`This link expires in ${expiresInMinutes} minutes and can only be used once.`)}
      ${paragraph("If you didn't request a password reset, you can ignore this email. Your password won't change.")}
      ${fallbackLink(resetUrl)}`,
    footerNote: `This email was sent because a password reset was requested for your ${SITE_NAME} account.`,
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
    heading: "Confirm your email address",
    preheader: `Your ${SITE_NAME} verification code is ${code}. It expires in ${expiresInMinutes} minutes.`,
    links: false,
    body: `${greeting(userName)}
      ${paragraph(`Enter this verification code on ${SITE_NAME} to confirm your email address:`)}
      ${codeCard({ code })}
      ${paragraph(`The code expires in ${expiresInMinutes} minutes. If you didn't request it, you can ignore this email.`)}
      ${paragraph(
        `For your security, don't share this code with anyone. ${SITE_NAME} will never ask for it by phone, chat or email.`,
        { muted: true, small: true },
      )}`,
    footerNote: `This email was sent because someone entered this address on ${SITE_NAME}.`,
  });

/**
 * Sent to the address an account just moved away from. If the owner did not
 * make the change, this is the only warning they get - the new address now
 * receives every password reset, so it has to reach the old inbox.
 */
export const getEmailChangedNoticeTemplate = (userName: string, newEmail: string) =>
  emailLayout({
    heading: "Your email address was changed",
    preheader: `The email address for your ${SITE_NAME} account is now ${newEmail}.`,
    body: `${greeting(userName)}
      ${paragraph(`The email address for your ${SITE_NAME} account was changed to ${strong(safe(newEmail))}.`)}
      ${paragraph(
        "From now on, use the new address to sign in. Booking confirmations, receipts and password reset emails will go there.",
      )}
      ${callout(
        `Please ${textLink(siteLink("/contact"), "contact our support team")} right away. Someone else may have access to your account.`,
        "danger",
        "Didn't make this change?",
      )}`,
    footerNote: "We sent this security notice to the previous email address on your account.",
  });

/**
 * Sent when a Google account is linked to an existing, verified account. From
 * then on that Google login opens this account, so the owner has to hear of it.
 */
export const getGoogleLinkedNoticeTemplate = (userName: string) =>
  emailLayout({
    heading: "Google sign-in was added to your account",
    preheader: `You can now sign in to ${SITE_NAME} with Google.`,
    body: `${greeting(userName)}
      ${paragraph(`You can now sign in to ${SITE_NAME} with Google as well as with your password.`)}
      ${callout(
        `${textLink(siteLink("/forgot-password"), "Reset your password")} and ${textLink(
          siteLink("/contact"),
          "contact our support team",
        )} right away.`,
        "danger",
        "Wasn't you?",
      )}`,
    footerNote: `We sent this security notice to the email address on your ${SITE_NAME} account.`,
  });

export const getAccountSuspendedTemplate = (notice: {
  name: string;
  reason: string;
  until?: Date | null;
  contactUrl: string;
}) =>
  emailLayout({
    heading: "Your account has been suspended",
    preheader: `Your ${SITE_NAME} account has been suspended${notice.until ? ` until ${notice.until.toUTCString()}` : ""}.`,
    body: `${greeting(notice.name)}
      ${paragraph(
        `We've suspended your ${SITE_NAME} account${
          notice.until ? ` until ${strong(notice.until.toUTCString())}` : ""
        }. While it's suspended, you won't be able to sign in or make bookings.`,
      )}
      ${reasonBox(notice.reason)}
      ${notice.until ? paragraph("Your account will be reactivated automatically when the suspension ends.") : ""}
      ${contactLine(notice.contactUrl)}`,
  });

export const getAccountBlockedTemplate = (notice: { name: string; reason: string; contactUrl: string }) =>
  emailLayout({
    heading: "Your account has been blocked",
    preheader: `Your ${SITE_NAME} account has been blocked.`,
    body: `${greeting(notice.name)}
      ${paragraph(`We've blocked your ${SITE_NAME} account. You can no longer sign in or make bookings.`)}
      ${reasonBox(notice.reason)}
      ${contactLine(notice.contactUrl)}`,
  });

export const getAccountReactivatedTemplate = (notice: { name: string; signInUrl: string }) =>
  emailLayout({
    heading: "Your account is active again",
    preheader: "You can sign in and book as usual.",
    body: `${greeting(notice.name)}
      ${paragraph(`Your ${SITE_NAME} account has been reactivated. You can sign in and make bookings as usual.`)}
      ${button(notice.signInUrl, "Sign in")}`,
  });

/** To a customer or owner when support starts a read-only "View as" of their account. */
export const getImpersonationNoticeTemplate = (notice: { name: string; minutes: number; contactUrl: string }) =>
  emailLayout({
    heading: "Our support team viewed your account",
    preheader: "A read-only view of your account was opened to help with a request.",
    body: `${greeting(notice.name)}
      ${paragraph(`A member of the ${SITE_NAME} support team opened a read-only view of your account to help with a request.`)}
      ${paragraph(
        `The view lasts at most ${notice.minutes} minutes. It can't change, book, cancel or pay for anything.`,
      )}
      ${paragraph(`If you didn't ask us for help, please ${textLink(notice.contactUrl, "contact us")}.`, {
        muted: true,
        small: true,
      })}`,
    footerNote: `We sent this notice to the email address on your ${SITE_NAME} account.`,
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
  const sameChannel = invoice.method.trim().toLowerCase() === invoice.provider.trim().toLowerCase();

  return emailLayout({
    heading: `Receipt from ${SITE_NAME}`,
    preheader: `${invoice.amount} was added to your wallet. Transaction ${invoice.transactionId}.`,
    body: `${lead(`Transaction ${safe(invoice.transactionId)}`)}
      ${amountCard("Amount paid", safe(invoice.amount), { note: `Paid on ${safe(paidAt)}` })}
      ${greeting(invoice.customerName)}
      ${paragraph(`Thanks for your payment. ${strong(safe(invoice.amount))} has been added to your ${SITE_NAME} wallet.`)}
      ${detailsTable(
        [
          ["Transaction ID", safe(invoice.transactionId), { mono: true }],
          ["Gateway reference", invoice.gatewayRef ? safe(invoice.gatewayRef) : "&mdash;", { mono: true }],
          ["Payment method", safe(invoice.method)],
          ["Paid via", sameChannel ? "" : safe(invoice.provider)],
          ["Date", safe(paidAt)],
          ["Status", badge("Paid", "success")],
          ["Wallet balance", safe(invoice.availableBalance), { strong: true }],
        ],
        { title: "Payment details" },
      )}
      ${button(siteLink(WALLET_PATH), "View wallet")}
      ${paragraph(
        "Please keep this receipt for your records. If you contact support about this payment, include the transaction ID.",
        { muted: true, small: true },
      )}`,
    footerNote: `This receipt confirms a payment made on ${SITE_NAME}.`,
  });
};

export const getDepositReleasedTemplate = (customerName: string, amount: string, salonName: string) =>
  emailLayout({
    heading: "Your deposit has been refunded",
    preheader: `${amount} is back in your wallet.`,
    body: `${greeting(customerName)}
      ${paragraph(`Your booking at ${strong(safe(salonName))} was cancelled, and your deposit has been returned to your wallet.`)}
      ${amountCard("Refunded", safe(amount), { note: "Available to use right away." })}
      ${button(siteLink(WALLET_PATH), "View wallet")}`,
  });

export const getDepositForfeitedTemplate = (customerName: string, amount: string, salonName: string) =>
  emailLayout({
    heading: "Your booking was marked as a no-show",
    preheader: `The ${amount} deposit for your booking at ${salonName} has been forfeited.`,
    body: `${greeting(customerName)}
      ${paragraph(
        `${strong(safe(salonName))} marked your booking as a no-show, so the ${strong(safe(amount))} deposit has been forfeited.`,
      )}
      ${subheading("Think this is a mistake?")}
      ${paragraph("You can appeal within 48 hours from My bookings. Our team will review it and let you know the outcome.")}
      ${button(siteLink(BOOKINGS_PATH), "Go to My bookings")}`,
  });

/** A no-show appeal (or an admin's reversal) was decided. */
export const getAppealResolvedTemplate = (
  customerName: string,
  salonName: string,
  outcome: { approve: boolean; amount: string; refunded: boolean; note?: string }
) =>
  outcome.approve
    ? emailLayout({
        heading: "Your appeal was successful",
        preheader: `We reversed the no-show at ${salonName}.`,
        body: `${greeting(customerName)}
          ${paragraph(`We reviewed the no-show on your booking at ${strong(safe(salonName))} and reversed it.`)}
          ${outcome.refunded ? amountCard("Refunded to your wallet", safe(outcome.amount)) : ""}
          ${paragraph("We're sorry for the inconvenience.")}`,
      })
    : emailLayout({
        heading: "An update on your appeal",
        preheader: `The no-show at ${salonName} will stand.`,
        body: `${greeting(customerName)}
          ${paragraph(
            `We've reviewed your appeal about the no-show at ${strong(
              safe(salonName),
            )}. After checking the booking, the no-show will stand and the deposit remains forfeited.`,
          )}
          ${reasonBox(outcome.note, "Note from our team")}
          ${paragraph("If you have more information, reply to this email.", { muted: true, small: true })}`,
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
  const destination = safe(payout.destination ?? salonName);
  return payout.paid
    ? emailLayout({
        heading: "Your payout is on its way",
        preheader: `${payout.amount} has been sent${payout.destination ? ` to ${payout.destination}` : ""}.`,
        body: `${greeting(ownerName)}
          ${paragraph(`We've sent your payout to ${destination}.`)}
          ${amountCard("Payout amount", safe(payout.amount))}
          ${detailsTable([
            ["Sent to", destination],
            ["Method", safe(method)],
            ["Reference", payout.reference ? safe(payout.reference) : "", { mono: true }],
          ])}
          ${paragraph("You can see the bookings included in this payout on your Earnings page.", { muted: true, small: true })}`,
      })
    : emailLayout({
        heading: "Your payout couldn't be completed",
        preheader: `Our transfer of ${payout.amount} didn't go through. The money is back in your balance.`,
        body: `${greeting(ownerName)}
          ${paragraph(`Our transfer of ${strong(safe(payout.amount))} to ${destination} didn't go through.`)}
          ${reasonBox(payout.failureReason)}
          ${paragraph("Your money is safe. It's back in your balance and will be included in your next payout.")}
          ${
            payout.settingsUrl
              ? `${paragraph("If your payout account details are wrong, please update them.")}${button(
                  payout.settingsUrl,
                  "Update payout account",
                )}`
              : paragraph("Please check your payout account details.")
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
    preheader: `${notice.amount}, expected by ${notice.expectedBy}.`,
    body: `${greeting(notice.ownerName)}
      ${paragraph("Your weekly payout is being processed.")}
      ${detailsTable([
        ["Amount", safe(notice.amount), { strong: true }],
        ["Sending to", safe(notice.destination)],
        ["Expected by", safe(notice.expectedBy)],
      ])}
      ${paragraph("We'll email you the transfer reference as soon as it's sent.", { muted: true, small: true })}`,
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
    heading: "Weekly payouts are ready for approval",
    preheader: `${summary.count} payout(s), ${summary.total} in total.`,
    body: `${paragraph(`The payout batch for the week of ${strong(safe(summary.week))} has run.`)}
      ${detailsTable([
        ["Payouts", String(summary.count)],
        ["Total", safe(summary.total), { strong: true }],
        ["Status", badge("Waiting for approval", "warning")],
      ])}
      ${
        summary.skipped.length
          ? detailsTable(
              summary.skipped.map((s) => [s.reason, String(s.count)] as DetailRow),
              { title: "Skipped" },
            )
          : ""
      }
      ${button(summary.url, "Review payouts")}`,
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
    heading: "A new payout account was added",
    preheader: `${notice.account} was added to your ${SITE_NAME} business.`,
    body: `${greeting(notice.ownerName)}
      ${paragraph(`A new payout account was added to your ${SITE_NAME} business:`)}
      ${detailsTable([["Payout account", safe(notice.account), { strong: true }]])}
      ${paragraph(
        `Our finance team verifies every new account before any money is sent to it.${
          notice.cooldownHours
            ? ` Payouts will keep going to your current account for at least ${notice.cooldownHours} hours.`
            : ""
        }`,
      )}
      ${callout(
        `Please ${textLink(notice.contactUrl, "contact us")} right away and change your password. Someone may be trying to redirect your payouts.`,
        "danger",
        "Didn't add this account?",
      )}`,
    footerNote: "We sent this security notice to every email address on your business.",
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
        heading: "Your payout account is verified",
        preheader: `Future payouts will go to ${notice.account}.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`Your payout account ${strong(safe(notice.account))} has been verified. Future payouts will be sent to it.`)}`,
      })
    : emailLayout({
        heading: "We couldn't verify your payout account",
        preheader: `${notice.account} could not be verified.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`We couldn't verify your payout account ${strong(safe(notice.account))}.`)}
          ${reasonBox(notice.reason)}
          ${paragraph("You can add the account again with the correct details.")}
          ${button(notice.settingsUrl, "Add payout account")}`,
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
        heading: "Your business details are verified",
        preheader: "Your legal name, trade licence and tax numbers have been verified.",
        body: `${greeting(notice.ownerName)}
          ${paragraph("Your business details (legal name, trade licence and tax numbers) have been verified.")}`,
      })
    : emailLayout({
        heading: "Your business details need an update",
        preheader: "We couldn't verify your business details.",
        body: `${greeting(notice.ownerName)}
          ${paragraph("We couldn't verify your business details.")}
          ${reasonBox(notice.reason)}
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
    reminder: "You have an outstanding balance",
    warning: "Online bookings will pause in 3 days",
    paused: "Online bookings are paused",
    resumed: "Online bookings have resumed",
  }[notice.kind];
  const amount = strong(safe(notice.amount));
  const unaffected = paragraph("Walk-ins and existing bookings are not affected.", { muted: true, small: true });
  const body = {
    reminder: paragraph(`Your business has ${amount} in unpaid fees. You can pay it with bKash in a few taps.`),
    warning: `${paragraph(
      `Your business has ${amount} in unpaid fees. If it isn't paid${
        notice.pauseDate ? ` by ${strong(safe(notice.pauseDate))}` : ""
      }, your salons will stop taking new online bookings.`,
    )}${unaffected}`,
    paused: `${paragraph(
      `Because ${amount} in fees is unpaid, your salons are no longer taking new online bookings. Bookings resume as soon as the balance is paid.`,
    )}${unaffected}`,
    resumed: paragraph("Thank you. Your balance is paid and your salons are taking online bookings again."),
  }[notice.kind];
  return emailLayout({
    heading,
    preheader:
      notice.kind === "resumed" ? "Your salons are taking online bookings again." : `Amount due: ${notice.amount}.`,
    body: `${greeting(notice.ownerName)}
      ${notice.kind === "resumed" ? "" : amountCard("Amount due", safe(notice.amount))}
      ${body}
      ${button(notice.url, notice.kind === "resumed" ? "Open Money" : "Pay now")}`,
  });
};

/* ------------------------------------------------------------ back office */

/** Another admin asked for a second pair of eyes on a money move. */
export const getApprovalRequestTemplate = (requesterName: string, summary: string, reason: string, url: string) =>
  emailLayout({
    heading: "Approval needed",
    preheader: `${requesterName} asked you to approve: ${summary}`,
    body: `${paragraph(`${strong(safe(requesterName))} has asked you to approve a change.`)}
      ${detailsTable([
        ["Request", safe(summary), { strong: true }],
        ["Reason", safe(reason)],
      ])}
      ${button(url, "Review request")}
      ${paragraph("This request expires in 24 hours.", { muted: true, small: true })}`,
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
    heading: `Join the ${SITE_NAME} team`,
    preheader: `${invite.inviterName} invited you to join ${SITE_NAME} as ${invite.roleLabel}.`,
    body: `${greeting(invite.name || "there")}
      ${paragraph(
        `${strong(safe(invite.inviterName))} has invited you to join ${SITE_NAME} as ${strong(safe(invite.roleLabel))}.`,
      )}
      ${button(invite.link, "Accept invitation")}
      ${paragraph(
        "Sign in (or create an account) with this email address, then accept the invitation. You'll set up an authenticator app before you can use the console.",
      )}
      ${paragraph(`This invitation expires on ${invite.expiresAt.toUTCString()}.`, { muted: true, small: true })}
      ${fallbackLink(invite.link)}`,
    footerNote: "If you weren't expecting this invitation, you can ignore this email.",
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
    preheader: notice.summary,
    body: `${paragraph(safe(notice.summary))}
      ${detailsTable([
        ["Changed by", safe(notice.actorName), { strong: true }],
        ["Reason", safe(notice.reason)],
      ])}
      ${paragraph("If you didn't expect this change, contact another super admin immediately.", { muted: true, small: true })}`,
  });

/** `system.watch`: the alerts that just started or stopped, in one email. */
export const getSystemAlertTemplate = (notice: {
  firing: Array<{ label: string; detail: string }>;
  resolved: Array<{ label: string; detail: string }>;
  url: string;
}) => {
  const rows = (items: Array<{ label: string; detail: string }>) =>
    items.map((i) => [i.label, safe(i.detail)] as DetailRow);
  return emailLayout({
    heading: notice.firing.length ? "System alert" : "System alert resolved",
    preheader: notice.firing.length
      ? `${notice.firing.length} check(s) started failing.`
      : `${notice.resolved.length} check(s) are healthy again.`,
    body: `${notice.firing.length ? detailsTable(rows(notice.firing), { title: "Started failing" }) : ""}
      ${notice.resolved.length ? detailsTable(rows(notice.resolved), { title: "Healthy again" }) : ""}
      ${button(notice.url, "Open System health")}`,
    footerNote:
      'You receive these because "Email me alerts" is on for your admin account. At most one email per alert every 6 hours.',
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
    heading: "Daily summary",
    preheader: `${digest.day}: ${
      digest.inbox.length ? `${digest.inbox.reduce((n, i) => n + i.count, 0)} item(s) need attention` : "nothing waiting"
    }${digest.alerts.length ? `, ${digest.alerts.length} alert(s) firing` : ""}.`,
    body: `${lead(safe(digest.day))}
      ${detailsTable(
        digest.kpis.map((k) => [k.label, safe(k.value), { strong: true }] as DetailRow),
        { title: "Yesterday" },
      )}
      ${
        digest.inbox.length
          ? detailsTable(
              digest.inbox.map((i) => [i.label, String(i.count), { strong: true }] as DetailRow),
              { title: "Needs attention" },
            )
          : `${subheading("Needs attention")}${paragraph("Nothing is waiting.")}`
      }
      ${
        digest.alerts.length
          ? detailsTable(
              digest.alerts.map((a) => [a.label, `since ${safe(a.since)}`] as DetailRow),
              { title: "Alerts firing" },
            )
          : `${subheading("Alerts firing")}${paragraph("None. All checks are healthy.")}`
      }
      ${button(digest.url, "Open the back office")}`,
  });

/** An admin's reply on a support ticket. The subject carries `[#<number>]`. */
export const getSupportReplyTemplate = (reply: { name: string; number: number; subject: string; body: string }) =>
  emailLayout({
    heading: escapeHtml(reply.subject),
    preheader: reply.body.replace(/\s+/g, " ").slice(0, 140),
    body: `${lead(`Support request #${reply.number}`)}
      ${greeting(reply.name)}
      ${paragraph(escapeMultiline(reply.body))}
      ${paragraph(`${SITE_NAME} Support`)}
      ${divider()}
      ${paragraph("To respond, simply reply to this email. Your reply goes straight to our support team.", {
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
        heading: "Your salon is now live",
        preheader: `${notice.salonName} is approved and customers can book it.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`${salon} has been approved. Customers can now find it on ${SITE_NAME} and book appointments.`)}
          ${button(notice.link, "View your salon")}`,
      });
    case "rejected":
      return emailLayout({
        heading: "Your salon needs a few changes",
        preheader: `We couldn't approve ${notice.salonName} yet.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`We couldn't approve ${salon} yet.`)}
          ${reasonBox(notice.reason)}
          ${reasonBox(notice.fixHint, "What to change")}
          ${paragraph("Update the details and save. Your salon will go back into our review queue.")}
          ${button(notice.link, "Update and resubmit")}
          ${contactLine(notice.contactUrl)}`,
      });
    case "suspended":
      return emailLayout({
        heading: "Your salon has been suspended",
        preheader: `${notice.salonName} has been suspended.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`We've suspended ${salon}. While it's suspended, customers can't find or book it.`)}
          ${reasonBox(notice.reason)}
          ${contactLine(notice.contactUrl)}`,
      });
    default:
      return emailLayout({
        heading: "Your salon is live again",
        preheader: `${notice.salonName} has been reactivated.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`${salon} has been reactivated. Customers can find and book it again.`)}
          ${button(notice.link, "View your salon")}`,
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
        heading: "Your application has been approved",
        preheader: `Welcome to ${SITE_NAME}. You can now add ${notice.businessName}.`,
        body: `${greeting(notice.name)}
          ${paragraph(`Your application for ${strong(safe(notice.businessName))} has been approved. Welcome to ${SITE_NAME}.`)}
          ${subheading("Next steps")}
          ${bulletList([
            "Sign out and sign back in so your salon owner tools appear.",
            "Add your salon from the dashboard.",
            "We review each salon before it goes live.",
          ])}
          ${button(notice.link, "Add your salon")}`,
      })
    : emailLayout({
        heading: "An update on your application",
        preheader: `We couldn't approve your application for ${notice.businessName}.`,
        body: `${greeting(notice.name)}
          ${paragraph(`We couldn't approve your application for ${strong(safe(notice.businessName))}.`)}
          ${reasonBox(notice.reason)}
          ${paragraph("You're welcome to correct the details and apply again.")}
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
    preheader: `Your review of ${notice.salonName} no longer appears on the salon's page.`,
    body: `${greeting(notice.name)}
      ${paragraph(
        `We've hidden your review of ${strong(
          safe(notice.salonName),
        )} because it doesn't meet our review guidelines. It no longer appears on the salon's page or counts toward its rating.`,
      )}
      ${reasonBox(notice.reason)}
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
    heading: `${safe(notice.salonName)} replied to your review`,
    preheader: notice.reply.replace(/\s+/g, " ").slice(0, 140),
    body: `${greeting(notice.name)}
      ${paragraph(`${strong(safe(notice.salonName))} responded to your review:`)}
      ${quote(escapeMultiline(notice.reply))}
      ${button(notice.salonUrl, "View on salon page")}`,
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
    heading: `You've been invited to join ${safe(invite.salonName)}`,
    preheader: `${invite.inviterName} invited you to work at ${invite.salonName} as ${branchRoleLabel(invite.role)}.`,
    body: `${greeting(invite.name || "there")}
      ${paragraph(
        `${strong(safe(invite.inviterName))} has invited you to join ${strong(safe(invite.salonName))} on ${SITE_NAME} as ${safe(
          branchRoleLabel(invite.role),
        )}.`,
      )}
      ${button(invite.link, "Accept invitation")}
      ${paragraph(
        "Sign in (or create an account) with this email address, then accept the invitation. You'll only see this branch's work.",
      )}
      ${paragraph(`This invitation expires on ${invite.expiresAt.toUTCString()}.`, { muted: true, small: true })}
      ${fallbackLink(invite.link)}`,
    footerNote: "If you weren't expecting this invitation, you can ignore this email.",
  });

export const getTeamJoinedTemplate = (notice: {
  ownerName: string;
  memberName: string;
  memberEmail: string;
  salonName: string;
  role: string;
}) =>
  emailLayout({
    heading: `${safe(notice.memberName)} joined your team`,
    preheader: `${notice.memberName} accepted your invitation to ${notice.salonName}.`,
    body: `${greeting(notice.ownerName)}
      ${paragraph(`${strong(safe(notice.memberName))} accepted your invitation and has joined your team.`)}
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
        heading: "Home Service is now live",
        preheader: `Customers can now book home visits from ${notice.salonName}.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`Home Service at ${salon} has been approved. Customers can now book your verified experts for home visits.`)}
          ${button(notice.link, "Open Home Service")}`,
      });
    case "branch_rejected":
      return emailLayout({
        heading: "Home Service needs a few changes",
        preheader: `We couldn't approve Home Service at ${notice.salonName} yet.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`We couldn't approve Home Service at ${salon} yet.`)}
          ${reasonBox(notice.reason)}
          ${paragraph("Once you've made the changes, turn Home Service on again and it will come back to our review queue.")}
          ${button(notice.link, "Update Home Service")}
          ${contactLine(notice.contactUrl)}`,
      });
    case "branch_suspended":
      return emailLayout({
        heading: "Home Service has been suspended",
        preheader: `Home Service at ${notice.salonName} has been suspended.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(
            `We've suspended Home Service at ${salon}. While it's suspended, customers can't book home visits from this branch.`,
          )}
          ${reasonBox(notice.reason)}
          ${contactLine(notice.contactUrl)}`,
      });
    case "expert_verified":
      return emailLayout({
        heading: "Your home expert is verified",
        preheader: `${notice.expertName ?? "Your expert"} can now take home visits.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`${expert} at ${salon} has been verified and can now take home visits for their linked services.`)}
          ${button(notice.link, "Open Home Service")}`,
      });
    default:
      return emailLayout({
        heading: "We couldn't verify your home expert",
        preheader: `${notice.expertName ?? "Your expert"} could not be verified.`,
        body: `${greeting(notice.ownerName)}
          ${paragraph(`We couldn't verify ${expert} at ${salon}.`)}
          ${reasonBox(notice.reason)}
          ${paragraph("Please update their documents and submit them again.")}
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
      ${
        notice.rows?.length
          ? detailsTable(
              notice.rows.map(([label, value]) => [label, safe(value)] as DetailRow),
              { title: "Visit details" },
            )
          : ""
      }
      ${
        notice.disclaimer?.trim()
          ? callout(escapeMultiline(notice.disclaimer.trim()), "neutral", "Cancellation policy you accepted")
          : ""
      }
      ${notice.cta ? button(notice.cta.url, notice.cta.label) : ""}
      ${notice.footnote ? paragraph(escapeHtml(notice.footnote), { muted: true, small: true }) : ""}`,
    footerNote: `You're receiving this email because you booked a home visit on ${SITE_NAME}.`,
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
      ["Maximum discount", safe(t.cap ?? "No limit")],
      ["Minimum order", safe(t.minOrder)],
      ["Valid on", safe(t.scopeText)],
      ["Expires", safe(t.expiresOn)],
    ],
    { title: "Reward details" },
  );

/** To a new customer who signed up with a friend's code, once their email is verified. */
export const getReferralWelcomeTemplate = (
  notice: RewardTermsText & { name: string; friendName: string | null; ctaUrl: string },
) =>
  emailLayout({
    heading: `Enjoy ${escapeHtml(notice.percent)}% off your first booking`,
    preheader: `Your welcome reward is applied automatically at checkout. No code needed.`,
    body: `${greeting(notice.name)}
      ${paragraph(
        `${notice.friendName ? `Thanks for joining ${SITE_NAME} through ${safe(notice.friendName)}'s invite. ` : `Welcome to ${SITE_NAME}. `}You get ${strong(
          `${safe(notice.percent)}% off your first booking`,
        )}, applied automatically when you book. There's no code to enter.`,
      )}
      ${rewardTermsRows(notice)}
      ${button(notice.ctaUrl, "Find a salon")}
      ${paragraph("One reward per booking. Valid on your first booking only.", { muted: true, small: true })}`,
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
        heading: `You've received a ${escapeHtml(notice.percent)}% reward`,
        preheader: `A ${notice.percent}% reward from the ${SITE_NAME} team, applied automatically.`,
        body: `${greeting(notice.name)}
          ${paragraph(
            `The ${SITE_NAME} team has given you ${strong(`${safe(notice.percent)}% off`)} one of your bookings. It's applied automatically when you book.`,
          )}
          ${rewardTermsRows(notice)}
          ${button(notice.ctaUrl, "View your rewards")}`,
      })
    : emailLayout({
        heading: `You've earned ${escapeHtml(notice.percent)}% off`,
        preheader: `${notice.friendName} completed their first booking, so you've earned a reward.`,
        body: `${greeting(notice.name)}
          ${paragraph(
            `${strong(safe(notice.friendName))} completed their first booking on ${SITE_NAME}, so you've earned ${strong(
              `${safe(notice.percent)}% off`,
            )} one of your bookings. It's applied automatically when you book.`,
          )}
          ${rewardTermsRows(notice)}
          ${button(notice.ctaUrl, "View your rewards")}
          ${paragraph("Keep inviting friends. Every friend's first booking earns you another reward.", {
            muted: true,
            small: true,
          })}`,
      });

/** A few days before an unused reward runs out. */
export const getReferralExpiringTemplate = (notice: RewardTermsText & { name: string; ctaUrl: string }) =>
  emailLayout({
    heading: `Your ${escapeHtml(notice.percent)}% reward expires soon`,
    preheader: `Book before ${notice.expiresOn} to use your ${notice.percent}% off.`,
    body: `${greeting(notice.name)}
      ${paragraph(
        `You still have ${strong(`${safe(notice.percent)}% off`)} on ${SITE_NAME}. Book before ${strong(
          safe(notice.expiresOn),
        )} and it will be applied automatically.`,
      )}
      ${rewardTermsRows(notice)}
      ${button(notice.ctaUrl, "Book now")}`,
  });

/* ---------------------------------------------------------------- reports */

/**
 * `owner.digest`: yesterday's online bookings per branch, for owners whose
 * booking emails are set to a daily digest.
 */
export const getOwnerDigestTemplate = (digest: {
  ownerName: string;
  day: string;
  lines: Array<{ name: string; booked: number; cancelled: number; today: number }>;
  calendarUrl: string;
}) => {
  const total = (pick: (l: (typeof digest.lines)[number]) => number) => digest.lines.reduce((n, l) => n + pick(l), 0);
  return emailLayout({
    heading: "Your daily booking summary",
    preheader: `${total((l) => l.booked)} new, ${total((l) => l.cancelled)} cancelled on ${digest.day}; ${total(
      (l) => l.today,
    )} on today.`,
    body: `${lead(safe(digest.day))}
      ${greeting(digest.ownerName)}
      ${paragraph(`Online bookings made on ${strong(safe(digest.day))}, per branch:`)}
      ${dataTable(
        [
          { label: "Branch" },
          { label: "New", align: "right" },
          { label: "Cancelled", align: "right" },
          { label: "On today", align: "right" },
        ],
        digest.lines.map((l) => [safe(l.name), String(l.booked), String(l.cancelled), `<strong>${l.today}</strong>`]),
      )}
      ${button(digest.calendarUrl, "Open today's calendar")}`,
    footerNote: "You get this because booking emails are set to a daily digest. Change it in Settings &rarr; Notifications.",
  });
};

/**
 * A message from the public contact form, forwarded to CONTACT_INBOX. Every
 * value here was typed by a visitor, so all of it is escaped.
 */
export const getContactInboxTemplate = (message: {
  ticketNumber: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  sentAt: string;
  ip: string;
  supportUrl: string;
}) =>
  emailLayout({
    heading: "New message from the contact form",
    preheader: `${message.name}: ${message.message.replace(/\s+/g, " ").slice(0, 120)}`,
    body: `${lead(`Support ticket #${message.ticketNumber}`)}
      ${detailsTable(
        [
          ["Name", safe(message.name)],
          ["Email", safe(message.email)],
          ["Subject", safe(message.subject || "—")],
          ["Sent", `${safe(message.sentAt)} (Asia/Dhaka)`],
          ["IP", safe(message.ip), { mono: true }],
        ],
        { title: "From" },
      )}
      ${quote(escapeMultiline(message.message))}
      ${button(message.supportUrl, "Open in the back office")}
      ${paragraph(`Answer from the back office (Support &rarr; #${message.ticketNumber}) so the reply is tracked.`, {
        muted: true,
        small: true,
      })}`,
  });

/* ---------------------------------------------------------------- generic */

/**
 * A plain notice in the shared layout: the default email for notifications
 * that have no template of their own (`notify`), and small one-off notices.
 * `paragraphs` are trusted HTML - escape what a person typed.
 */
export const getSimpleNoticeTemplate = (notice: {
  name: string;
  heading: string;
  paragraphs: string[];
  cta?: { label: string; url: string } | null;
  preheader?: string;
  footerNote?: string;
}) =>
  emailLayout({
    heading: escapeHtml(notice.heading),
    preheader: notice.preheader,
    body: `${greeting(notice.name)}
      ${notice.paragraphs.map((p) => paragraph(p)).join("")}
      ${notice.cta ? button(notice.cta.url, notice.cta.label) : ""}`,
    footerNote: notice.footerNote,
  });
