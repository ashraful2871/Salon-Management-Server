/**
 * Writes every email template, filled with sample data, to one HTML file each
 * so the design can be checked in a browser without sending anything.
 *
 *   npm run preview:emails            # -> email-previews/*.html (+ .txt)
 *   npm run preview:emails -- out-dir
 *
 * Nothing is sent and nothing touches the database. The logo loads from
 * EMAIL_LOGO_URL / FRONTEND_URL, so with a localhost frontend it shows only
 * while the frontend is running.
 */
import fs from "fs";
import path from "path";
import { htmlToText } from "../app/utils/email/layout";
import * as T from "../app/utils/emailTemplates";

const outDir = path.resolve(process.argv[2] || "email-previews");
const inAWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
const terms = { percent: "10", cap: "৳300", minOrder: "৳500", scopeText: "salon and home bookings", expiresOn: "19 Dec 2026" };

const samples: Record<string, string> = {
  "otp-verification": T.getOtpEmailTemplate("Rahim Uddin", "482913", 10),
  "password-reset": T.getPasswordResetTemplate("Rahim Uddin", "https://example.com/reset-password?token=abc123", 30),
  "booking-confirmation": T.getBookingConfirmationTemplate(
    "Rahim Uddin",
    "Glow & Go Salon, Gulshan",
    "Haircut & Beard Trim",
    "Sat, 6 Dec 2026",
    "4:30 PM",
    "৳1,200",
    { token: "TKN-EYCES", serialNumber: 7, staffName: "Karim", counterName: "Counter 2" },
  ),
  "booking-new-owner": T.getNewBookingOwnerTemplate({
    ownerName: "Nusrat",
    salonName: "Glow & Go Salon, Gulshan",
    customerName: "Rahim Uddin",
    serviceName: "Haircut & Beard Trim",
    counterName: "Counter 2",
    serialNumber: 7,
    token: "TKN-EYCES",
    date: "Sat, 6 Dec 2026",
    time: "4:30 PM",
    dueAtCounter: "৳1,200",
  }),
  "booking-reminder": T.getBookingReminderTemplate({
    customerName: "Rahim Uddin",
    when: "tomorrow",
    salonName: "Glow & Go Salon, Gulshan",
    salonAddress: "House 12, Road 45, Gulshan 2, Dhaka",
    salonPhone: "01700-000000",
    serviceName: "Haircut & Beard Trim",
    date: "Sat, 6 Dec 2026",
    time: "4:30 PM",
    token: "TKN-EYCES",
    serialNumber: 7,
    dueAtSalon: "৳1,200",
    cancellation: "Free cancellation until <strong>Sat, 6 Dec, 2:30 PM</strong>.",
    manageUrl: "https://example.com/dashboard/appointments",
  }),
  "booking-rescheduled": T.getBookingRescheduledTemplate({
    name: "Rahim Uddin",
    salonName: "Glow & Go Salon",
    serviceName: "Haircut",
    token: "TKN-EYCES",
    from: "Sat 6 Dec, 4:30 PM",
    to: "Sat 6 Dec, 6:00 PM",
    contactUrl: "https://example.com/contact",
  }),
  "booking-cancelled-admin": T.getBookingCancelledByAdminTemplate({
    audience: "customer",
    name: "Rahim Uddin",
    salonName: "Glow & Go Salon",
    serviceName: "Haircut",
    when: "Sat 6 Dec, 4:30 PM",
    token: "TKN-EYCES",
    reason: "The salon is closed for repairs that day.",
    refund: "৳200",
    contactUrl: "https://example.com/contact",
  }),
  "wallet-receipt": T.getWalletTopupInvoiceTemplate({
    customerName: "Rahim Uddin",
    transactionId: "WTU-20261203-8F2KQ",
    amount: "৳1,000",
    availableBalance: "৳1,450",
    method: "bKash",
    gatewayRef: "BK8XYZ12345",
    paidAt: new Date(),
    provider: "bKash",
  }),
  "deposit-forfeited": T.getDepositForfeitedTemplate("Rahim Uddin", "৳200", "Glow & Go Salon"),
  "payout-sent": T.getPayoutUpdateTemplate("Nusrat", "Glow & Go Salon", {
    paid: true,
    amount: "৳24,500",
    method: "BKASH",
    reference: "PAY-77812",
    destination: "bKash ••• 4821",
  }),
  "payout-failed": T.getPayoutUpdateTemplate("Nusrat", "Glow & Go Salon", {
    paid: false,
    amount: "৳24,500",
    failureReason: "The account number was not recognised by the bank",
    destination: "City Bank ••• 0912",
    settingsUrl: "https://example.com/dashboard/money/payout-settings",
  }),
  "dues-warning": T.getDuesNoticeTemplate({
    ownerName: "Nusrat",
    kind: "warning",
    amount: "৳3,250",
    pauseDate: "8 Dec 2026",
    url: "https://example.com/dashboard/money",
  }),
  "email-changed": T.getEmailChangedNoticeTemplate("Rahim Uddin", "rahim.new@example.com"),
  "account-suspended": T.getAccountSuspendedTemplate({
    name: "Rahim Uddin",
    reason: "Repeated no-shows.",
    until: inAWeek,
    contactUrl: "https://example.com/contact",
  }),
  "salon-approved": T.getSalonStatusTemplate({
    kind: "approved",
    ownerName: "Nusrat",
    salonName: "Glow & Go Salon",
    link: "https://example.com/salons/1",
    contactUrl: "https://example.com/contact",
  }),
  "salon-rejected": T.getSalonStatusTemplate({
    kind: "rejected",
    ownerName: "Nusrat",
    salonName: "Glow & Go Salon",
    reason: "The photos do not show the salon.",
    fixHint: "Upload at least one photo of the front and one of the inside.",
    link: "https://example.com/dashboard/salons/1",
    contactUrl: "https://example.com/contact",
  }),
  "owner-application-approved": T.getOwnerApplicationDecisionTemplate({
    approved: true,
    name: "Nusrat",
    businessName: "Glow & Go",
    link: "https://example.com/dashboard/add-salon",
    contactUrl: "https://example.com/contact",
  }),
  "team-invitation": T.getTeamInvitationTemplate({
    name: "Karim",
    inviterName: "Nusrat",
    salonName: "Glow & Go Salon",
    role: "STYLIST",
    link: "https://example.com/invite/abc",
    expiresAt: inAWeek,
  }),
  "review-reply": T.getReviewReplyTemplate({
    name: "Rahim Uddin",
    salonName: "Glow & Go Salon",
    reply: "Thank you for the kind words, Rahim!\nSee you next time.",
    salonUrl: "https://example.com/salons/1",
  }),
  "support-reply": T.getSupportReplyTemplate({
    name: "Rahim Uddin",
    number: 1042,
    subject: "Refund for my cancelled booking",
    body: "Hi Rahim,\n\nThe ৳200 deposit is back in your wallet. Sorry for the trouble!",
  }),
  "home-visit-confirmed": T.getHomeVisitTemplate({
    heading: "Your home visit is booked",
    name: "Ayesha",
    lines: [
      "Sadia from Glow & Go Salon will come to you on Sat 6 Dec, 11:00 AM.",
      "Your ৳500 advance is held by Stylio; the salon is paid after the visit. ৳1,500 is left to pay on the day.",
    ],
    highlight: { label: "Start code", value: "4821", note: "Read it to your expert when they arrive, not before." },
    rows: [
      ["Visit", "HOME-7Q2K"],
      ["When", "Sat 6 Dec, 11:00 AM"],
      ["Address", "House 8, Road 16, Mirpur 12"],
      ["Total", "৳2,000"],
      ["Advance paid", "৳500"],
    ],
    disclaimer: "Free cancellation until 24 hours before the visit. After that the advance is not refunded.",
    cta: { label: "View my visit", url: "https://example.com/home-service/booking/1" },
  }),
  "referral-welcome": T.getReferralWelcomeTemplate({ ...terms, name: "Ayesha", friendName: "Rahim", ctaUrl: "https://example.com/salons" }),
  "admin-digest": T.getAdminDigestTemplate({
    day: "2 Dec 2026",
    kpis: [
      { label: "Bookings", value: "128" },
      { label: "Revenue", value: "৳18,400" },
    ],
    inbox: [{ label: "Salon approvals", count: 3 }],
    alerts: [],
    url: "https://example.com/dashboard/admin",
  }),
  "system-alert": T.getSystemAlertTemplate({
    firing: [{ label: "Email delivery", detail: "12 failures in the last hour" }],
    resolved: [],
    url: "https://example.com/dashboard/admin/system",
  }),
  "generic-notice": T.getSimpleNoticeTemplate({
    name: "Nusrat",
    heading: "Till short by ৳150 at Glow & Go Salon",
    badge: { text: "Till short", tone: "warning" },
    paragraphs: ["The 2026-12-02 close counted ৳9,850 cash against ৳10,000 expected."],
    cta: { label: "Open the day close", url: "https://example.com/dashboard/close" },
  }),
};

fs.mkdirSync(outDir, { recursive: true });
for (const [name, html] of Object.entries(samples)) {
  fs.writeFileSync(path.join(outDir, `${name}.html`), html);
  fs.writeFileSync(path.join(outDir, `${name}.txt`), htmlToText(html));
}
console.log(`Wrote ${Object.keys(samples).length} previews to ${outDir}`);
