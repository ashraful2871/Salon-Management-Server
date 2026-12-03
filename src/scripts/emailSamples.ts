/**
 * Every email the API sends, filled with sample data: one entry per template
 * and per variant (approved / rejected, paid / failed …). Used by
 * `npm run preview:emails` to write them to files or send them to an inbox.
 *
 * Built on call, not at import, so a script can point the site and logo at
 * another address first. Nothing here touches the database.
 */
import { SITE_NAME } from "../app/utils/brand";
import { siteLink } from "../app/utils/email/layout";
import * as T from "../app/utils/emailTemplates";

export type EmailSample = {
  /** File name and `--only` key, e.g. "booking-confirmation". */
  name: string;
  group: string;
  subject: string;
  html: string;
};

export const buildEmailSamples = (): EmailSample[] => {
  const inAWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const contactUrl = siteLink("/contact");
  const terms = {
    percent: "10",
    cap: "৳300",
    minOrder: "৳500",
    scopeText: "salon and home bookings",
    expiresOn: "19 Dec 2026",
  };
  const homeLink = siteLink("/dashboard/home-service");

  const samples: Array<[group: string, name: string, subject: string, html: string]> = [
    /* ------------------------------------------------------------ account */
    ["Account", "otp-verification", `482913 is your ${SITE_NAME} verification code`, T.getOtpEmailTemplate("Rahim Uddin", "482913", 10)],
    [
      "Account",
      "password-reset",
      `Reset your password - ${SITE_NAME}`,
      T.getPasswordResetTemplate("Rahim Uddin", siteLink("/reset-password?token=preview"), 30),
    ],
    [
      "Account",
      "email-changed",
      `Your ${SITE_NAME} email address was changed`,
      T.getEmailChangedNoticeTemplate("Rahim Uddin", "rahim.new@example.com"),
    ],
    ["Account", "google-linked", `Google sign-in was added to your ${SITE_NAME} account`, T.getGoogleLinkedNoticeTemplate("Rahim Uddin")],
    [
      "Account",
      "account-suspended",
      `Your ${SITE_NAME} account has been suspended`,
      T.getAccountSuspendedTemplate({ name: "Rahim Uddin", reason: "Repeated no-shows.", until: inAWeek, contactUrl }),
    ],
    [
      "Account",
      "account-blocked",
      `Your ${SITE_NAME} account has been blocked`,
      T.getAccountBlockedTemplate({ name: "Rahim Uddin", reason: "Fraudulent bookings.", contactUrl }),
    ],
    [
      "Account",
      "account-reactivated",
      `Your ${SITE_NAME} account is active again`,
      T.getAccountReactivatedTemplate({ name: "Rahim Uddin", signInUrl: siteLink("/login") }),
    ],
    [
      "Account",
      "impersonation-notice",
      `Our support team viewed your ${SITE_NAME} account`,
      T.getImpersonationNoticeTemplate({ name: "Rahim Uddin", minutes: 15, contactUrl }),
    ],

    /* ----------------------------------------------------------- bookings */
    [
      "Bookings",
      "booking-confirmation",
      "Booking confirmed - Glow & Go Salon, Gulshan",
      T.getBookingConfirmationTemplate(
        "Rahim Uddin",
        "Glow & Go Salon, Gulshan",
        "Haircut & Beard Trim",
        "Sat, 6 Dec 2026",
        "4:30 PM",
        "৳1,200",
        { token: "TKN-EYCES", serialNumber: 7, staffName: "Karim", counterName: "Counter 2" },
      ),
    ],
    [
      "Bookings",
      "booking-new-owner",
      "New booking: Haircut & Beard Trim, Sat 6 Dec at 4:30 PM",
      T.getNewBookingOwnerTemplate({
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
    ],
    [
      "Bookings",
      "booking-reminder",
      "Reminder: your appointment is tomorrow at 4:30 PM",
      T.getBookingReminderTemplate({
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
        manageUrl: siteLink("/dashboard/appointments"),
      }),
    ],
    [
      "Bookings",
      "booking-rescheduled",
      "Your booking has a new time",
      T.getBookingRescheduledTemplate({
        name: "Rahim Uddin",
        salonName: "Glow & Go Salon",
        serviceName: "Haircut",
        token: "TKN-EYCES",
        from: "Sat 6 Dec, 4:30 PM",
        to: "Sat 6 Dec, 6:00 PM",
        contactUrl,
      }),
    ],
    [
      "Bookings",
      "booking-cancelled-customer",
      "Your booking has been cancelled",
      T.getBookingCancelledByAdminTemplate({
        audience: "customer",
        name: "Rahim Uddin",
        salonName: "Glow & Go Salon",
        serviceName: "Haircut",
        when: "Sat 6 Dec, 4:30 PM",
        token: "TKN-EYCES",
        reason: "The salon is closed for repairs that day.",
        refund: "৳200",
        contactUrl,
      }),
    ],
    [
      "Bookings",
      "booking-cancelled-salon",
      "A booking at Glow & Go Salon has been cancelled",
      T.getBookingCancelledByAdminTemplate({
        audience: "salon",
        name: "Nusrat",
        salonName: "Glow & Go Salon",
        serviceName: "Haircut",
        when: "Sat 6 Dec, 4:30 PM",
        token: "TKN-EYCES",
        reason: "The customer asked us to cancel after a family emergency.",
        refund: null,
        contactUrl,
      }),
    ],
    [
      "Bookings",
      "deposit-refunded",
      "Your deposit has been refunded",
      T.getDepositReleasedTemplate("Rahim Uddin", "৳200", "Glow & Go Salon"),
    ],
    [
      "Bookings",
      "deposit-forfeited",
      "Your booking was marked as a no-show",
      T.getDepositForfeitedTemplate("Rahim Uddin", "৳200", "Glow & Go Salon"),
    ],
    [
      "Bookings",
      "appeal-approved",
      "Your appeal was successful",
      T.getAppealResolvedTemplate("Rahim Uddin", "Glow & Go Salon", { approve: true, amount: "৳200", refunded: true }),
    ],
    [
      "Bookings",
      "appeal-rejected",
      "An update on your appeal",
      T.getAppealResolvedTemplate("Rahim Uddin", "Glow & Go Salon", {
        approve: false,
        amount: "৳200",
        refunded: false,
        note: "The salon's check-in log shows no arrival within 30 minutes of the booking time.",
      }),
    ],
    [
      "Bookings",
      "review-reply",
      "Glow & Go Salon replied to your review",
      T.getReviewReplyTemplate({
        name: "Rahim Uddin",
        salonName: "Glow & Go Salon",
        reply: "Thank you for the kind words, Rahim!\nSee you next time.",
        salonUrl: siteLink("/salons"),
      }),
    ],
    [
      "Bookings",
      "review-hidden",
      "Your review has been hidden",
      T.getReviewHiddenTemplate({ name: "Rahim Uddin", salonName: "Glow & Go Salon", reason: "Contains personal information.", contactUrl }),
    ],

    /* ----------------------------------------------------------- payments */
    [
      "Payments",
      "wallet-receipt",
      "Payment receipt - ৳1,000 added to your wallet",
      T.getWalletTopupInvoiceTemplate({
        customerName: "Rahim Uddin",
        transactionId: "WTU-20261203-8F2KQ",
        amount: "৳1,000",
        availableBalance: "৳1,450",
        method: "bKash",
        gatewayRef: "BK8XYZ12345",
        paidAt: new Date(),
        provider: "bKash",
      }),
    ],

    /* -------------------------------------------------------- salon owner */
    [
      "Salon owner",
      "owner-application-approved",
      "Your salon owner application has been approved",
      T.getOwnerApplicationDecisionTemplate({
        approved: true,
        name: "Nusrat",
        businessName: "Glow & Go",
        link: siteLink("/dashboard/add-salon"),
        contactUrl,
      }),
    ],
    [
      "Salon owner",
      "owner-application-rejected",
      "An update on your salon owner application",
      T.getOwnerApplicationDecisionTemplate({
        approved: false,
        name: "Nusrat",
        businessName: "Glow & Go",
        reason: "The trade licence number doesn't match the business name.",
        link: siteLink("/become-a-salon-owner"),
        contactUrl,
      }),
    ],
    [
      "Salon owner",
      "salon-approved",
      "Glow & Go Salon is now live",
      T.getSalonStatusTemplate({ kind: "approved", ownerName: "Nusrat", salonName: "Glow & Go Salon", link: siteLink("/salons"), contactUrl }),
    ],
    [
      "Salon owner",
      "salon-rejected",
      "Glow & Go Salon needs a few changes",
      T.getSalonStatusTemplate({
        kind: "rejected",
        ownerName: "Nusrat",
        salonName: "Glow & Go Salon",
        reason: "The photos do not show the salon.",
        fixHint: "Upload at least one photo of the front and one of the inside.",
        link: siteLink("/dashboard"),
        contactUrl,
      }),
    ],
    [
      "Salon owner",
      "salon-suspended",
      "Glow & Go Salon has been suspended",
      T.getSalonStatusTemplate({
        kind: "suspended",
        ownerName: "Nusrat",
        salonName: "Glow & Go Salon",
        reason: "Several customers reported the salon closed during booked hours.",
        link: siteLink("/dashboard"),
        contactUrl,
      }),
    ],
    [
      "Salon owner",
      "salon-reactivated",
      "Glow & Go Salon is live again",
      T.getSalonStatusTemplate({ kind: "reactivated", ownerName: "Nusrat", salonName: "Glow & Go Salon", link: siteLink("/salons"), contactUrl }),
    ],
    [
      "Salon owner",
      "owner-daily-digest",
      "12 new bookings yesterday",
      T.getOwnerDigestTemplate({
        ownerName: "Nusrat",
        day: "Tue, 2 Dec 2026",
        lines: [
          { name: "Glow & Go, Gulshan", booked: 7, cancelled: 1, today: 9 },
          { name: "Glow & Go, Banani", booked: 4, cancelled: 0, today: 5 },
          { name: "Glow & Go, Dhanmondi", booked: 1, cancelled: 1, today: 2 },
        ],
        calendarUrl: siteLink("/dashboard/calendar"),
      }),
    ],
    [
      "Salon owner",
      "till-short-notice",
      "Till short by ৳150 at Glow & Go Salon",
      T.getSimpleNoticeTemplate({
        name: "Nusrat",
        heading: "Till short by ৳150 at Glow & Go Salon",
        paragraphs: ["The 2 Dec close counted ৳9,850 cash against ৳10,000 expected."],
        cta: { label: "Open the day close", url: siteLink("/dashboard") },
      }),
    ],
    [
      "Salon owner",
      "payout-sent",
      "Your payout of ৳24,500 is on its way",
      T.getPayoutUpdateTemplate("Nusrat", "Glow & Go Salon", {
        paid: true,
        amount: "৳24,500",
        method: "BKASH",
        reference: "PAY-77812",
        destination: "bKash ••• 4821",
      }),
    ],
    [
      "Salon owner",
      "payout-failed",
      "Your payout couldn't be completed",
      T.getPayoutUpdateTemplate("Nusrat", "Glow & Go Salon", {
        paid: false,
        amount: "৳24,500",
        failureReason: "The account number was not recognised by the bank.",
        destination: "City Bank ••• 0912",
        settingsUrl: siteLink("/dashboard/money/payout-settings"),
      }),
    ],
    [
      "Salon owner",
      "payout-prepared",
      "Your payout is being prepared",
      T.getPayoutPreparedTemplate({ ownerName: "Nusrat", amount: "৳24,500", destination: "bKash ••• 4821", expectedBy: "Thu, 4 Dec 2026" }),
    ],
    [
      "Salon owner",
      "payout-account-added",
      "A new payout account was added",
      T.getPayoutAccountAddedTemplate({ ownerName: "Nusrat", account: "bKash ••• 4821", cooldownHours: 72, contactUrl }),
    ],
    [
      "Salon owner",
      "payout-account-verified",
      "Your payout account is verified",
      T.getPayoutAccountDecisionTemplate({
        ownerName: "Nusrat",
        account: "bKash ••• 4821",
        verified: true,
        settingsUrl: siteLink("/dashboard/money/payout-settings"),
      }),
    ],
    [
      "Salon owner",
      "payout-account-rejected",
      "We couldn't verify your payout account",
      T.getPayoutAccountDecisionTemplate({
        ownerName: "Nusrat",
        account: "City Bank ••• 0912",
        verified: false,
        reason: "The account holder's name doesn't match the business owner.",
        settingsUrl: siteLink("/dashboard/money/payout-settings"),
      }),
    ],
    [
      "Salon owner",
      "kyc-verified",
      "Your business details are verified",
      T.getKycDecisionTemplate({ ownerName: "Nusrat", verified: true, settingsUrl: siteLink("/dashboard") }),
    ],
    [
      "Salon owner",
      "kyc-rejected",
      "Your business details need an update",
      T.getKycDecisionTemplate({
        ownerName: "Nusrat",
        verified: false,
        reason: "The trade licence has expired.",
        settingsUrl: siteLink("/dashboard"),
      }),
    ],
    ...(["reminder", "warning", "paused", "resumed"] as const).map(
      (kind): [string, string, string, string] => [
        "Salon owner",
        `dues-${kind}`,
        {
          reminder: "You have an outstanding balance of ৳3,250",
          warning: "Online bookings will pause in 3 days",
          paused: "Online bookings are paused",
          resumed: "Online bookings have resumed",
        }[kind],
        T.getDuesNoticeTemplate({ ownerName: "Nusrat", kind, amount: "৳3,250", pauseDate: "8 Dec 2026", url: siteLink("/dashboard/money") }),
      ],
    ),
    [
      "Salon owner",
      "team-invitation",
      "You've been invited to join Glow & Go Salon",
      T.getTeamInvitationTemplate({
        name: "Karim",
        inviterName: "Nusrat",
        salonName: "Glow & Go Salon",
        role: "STYLIST",
        link: siteLink("/invite/preview"),
        expiresAt: inAWeek,
      }),
    ],
    [
      "Salon owner",
      "team-joined",
      "Karim joined your team",
      T.getTeamJoinedTemplate({
        ownerName: "Nusrat",
        memberName: "Karim",
        memberEmail: "karim@example.com",
        salonName: "Glow & Go Salon",
        role: "STYLIST",
      }),
    ],

    /* ------------------------------------------------------- home service */
    [
      "Home Service",
      "home-visit-confirmed",
      "Your home visit is booked for Sat 6 Dec, 11:00 AM",
      T.getHomeVisitTemplate({
        heading: "Your home visit is booked",
        name: "Ayesha",
        lines: [
          "Sadia from Glow & Go Salon will come to you on Sat 6 Dec, 11:00 AM.",
          `Your ৳500 advance is held by ${SITE_NAME}; the salon is paid after the visit. ৳1,500 is left to pay on the day.`,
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
        cta: { label: "View my visit", url: siteLink("/home-service") },
      }),
    ],
    [
      "Home Service",
      "home-branch-approved",
      "Home Service is now live at Glow & Go Salon",
      T.getHomeServiceDecisionTemplate({ kind: "branch_approved", ownerName: "Nusrat", salonName: "Glow & Go Salon", link: homeLink, contactUrl }),
    ],
    [
      "Home Service",
      "home-branch-rejected",
      "Home Service at Glow & Go Salon needs a few changes",
      T.getHomeServiceDecisionTemplate({
        kind: "branch_rejected",
        ownerName: "Nusrat",
        salonName: "Glow & Go Salon",
        reason: "No verified experts are linked to the home menu yet.",
        link: homeLink,
        contactUrl,
      }),
    ],
    [
      "Home Service",
      "home-branch-suspended",
      "Home Service at Glow & Go Salon has been suspended",
      T.getHomeServiceDecisionTemplate({
        kind: "branch_suspended",
        ownerName: "Nusrat",
        salonName: "Glow & Go Salon",
        reason: "Two safety reports are under review.",
        link: homeLink,
        contactUrl,
      }),
    ],
    [
      "Home Service",
      "home-expert-verified",
      "Sadia is verified for home visits",
      T.getHomeServiceDecisionTemplate({
        kind: "expert_verified",
        ownerName: "Nusrat",
        salonName: "Glow & Go Salon",
        expertName: "Sadia",
        link: homeLink,
        contactUrl,
      }),
    ],
    [
      "Home Service",
      "home-expert-rejected",
      "We couldn't verify Sadia",
      T.getHomeServiceDecisionTemplate({
        kind: "expert_rejected",
        ownerName: "Nusrat",
        salonName: "Glow & Go Salon",
        expertName: "Sadia",
        reason: "The NID photo is blurred.",
        link: homeLink,
        contactUrl,
      }),
    ],

    /* ---------------------------------------------------------- referrals */
    [
      "Referrals",
      "referral-welcome",
      "Enjoy 10% off your first booking",
      T.getReferralWelcomeTemplate({ ...terms, name: "Ayesha", friendName: "Rahim", ctaUrl: siteLink("/salons") }),
    ],
    [
      "Referrals",
      "referral-earned",
      "You've earned 10% off",
      T.getReferralEarnedTemplate({ ...terms, name: "Rahim", friendName: "Ayesha", ctaUrl: siteLink("/dashboard/referrals") }),
    ],
    [
      "Referrals",
      "referral-granted",
      `You've received a 10% reward from ${SITE_NAME}`,
      T.getReferralEarnedTemplate({
        ...terms,
        name: "Rahim",
        friendName: "",
        fromTeam: true,
        ctaUrl: siteLink("/dashboard/referrals"),
      }),
    ],
    [
      "Referrals",
      "referral-expiring",
      "Your 10% reward expires soon",
      T.getReferralExpiringTemplate({ ...terms, name: "Rahim", ctaUrl: siteLink("/salons") }),
    ],

    /* -------------------------------------------------- team & back office */
    [
      "Back office",
      "support-reply",
      "[#1042] Re: Refund for my cancelled booking",
      T.getSupportReplyTemplate({
        name: "Rahim Uddin",
        number: 1042,
        subject: "Refund for my cancelled booking",
        body: "Hi Rahim,\n\nThe ৳200 deposit is back in your wallet. Sorry for the trouble!",
      }),
    ],
    [
      "Back office",
      "contact-form-inbox",
      "[#1043] Contact: Question about home visits (from Ayesha)",
      T.getContactInboxTemplate({
        ticketNumber: 1043,
        name: "Ayesha",
        email: "ayesha@example.com",
        subject: "Question about home visits",
        message: "Hello,\nDo your experts bring their own products for a bridal makeup visit?\nThanks!",
        sentAt: "3 Dec 2026, 4:12 pm",
        ip: "203.0.113.24",
        supportUrl: siteLink("/dashboard/admin/support"),
      }),
    ],
    [
      "Back office",
      "admin-invitation",
      `You're invited to join the ${SITE_NAME} team`,
      T.getAdminInvitationTemplate({
        name: "Tanvir",
        inviterName: "Farhana",
        roleLabel: "Support agent",
        link: siteLink("/admin-invite/preview"),
        expiresAt: inAWeek,
      }),
    ],
    [
      "Back office",
      "admin-team-change",
      "An admin's role was changed",
      T.getAdminTeamChangeTemplate({
        heading: "An admin's role was changed",
        summary: "Tanvir is now Finance instead of Support agent.",
        actorName: "Farhana",
        reason: "Moving to the finance team.",
      }),
    ],
    [
      "Back office",
      "approval-request",
      "Approval needed: wallet adjustment of ৳500",
      T.getApprovalRequestTemplate(
        "Tanvir",
        "Credit ৳500 to Rahim Uddin's wallet",
        "Goodwill for a salon cancellation.",
        siteLink("/dashboard/admin"),
      ),
    ],
    [
      "Back office",
      "payout-batch-summary",
      "Weekly payouts are ready for approval",
      T.getPayoutBatchSummaryTemplate({
        week: "24 Nov 2026",
        count: 38,
        total: "৳4,12,800",
        skipped: [
          { reason: "Below the minimum", count: 5 },
          { reason: "No verified payout account", count: 2 },
        ],
        url: siteLink("/dashboard/admin"),
      }),
    ],
    [
      "Back office",
      "system-alert",
      "System alert: Email delivery",
      T.getSystemAlertTemplate({
        firing: [{ label: "Email delivery", detail: "12 failures in the last hour" }],
        resolved: [],
        url: siteLink("/dashboard/admin"),
      }),
    ],
    [
      "Back office",
      "system-alert-resolved",
      "Resolved: Email delivery",
      T.getSystemAlertTemplate({
        firing: [],
        resolved: [{ label: "Email delivery", detail: "Healthy for 30 minutes" }],
        url: siteLink("/dashboard/admin"),
      }),
    ],
    [
      "Back office",
      "admin-daily-digest",
      `${SITE_NAME} daily summary - 2 Dec 2026`,
      T.getAdminDigestTemplate({
        day: "Tue, 2 Dec 2026",
        kpis: [
          { label: "Bookings", value: "128" },
          { label: "Revenue", value: "৳18,400" },
          { label: "New customers", value: "41" },
        ],
        inbox: [
          { label: "Salon approvals", count: 3 },
          { label: "Support tickets", count: 5 },
        ],
        alerts: [],
        url: siteLink("/dashboard/admin"),
      }),
    ],
  ];

  return samples.map(([group, name, subject, html]) => ({ group, name, subject, html }));
};
