import config from "../../../config";
import prisma from "../../shared/prisma";
import { sendEmail } from "../../utils/emailSender";
import { button, detailsTable, emailLayout, escapeMultiline, paragraph, quote } from "../../utils/email/layout";
import { escapeHtml } from "../../utils/emailTemplates";
import { ContactMessage } from "./contact.validation";

/** A booking code quoted anywhere in the message, e.g. "TKN-EYCES". */
const BOOKING_TOKEN = /\bTKN-[A-Z0-9]{4,8}\b/i;

/**
 * Stores a message from the public contact form as a support ticket (its first
 * message is the visitor's text), then forwards it to CONTACT_INBOX when that
 * is set. The ticket is the record: an unset inbox or a failed email still
 * answers success. Every value the visitor typed goes through escapeHtml.
 */
const sendContactMessage = async (body: ContactMessage, ip: string) => {
  const name = body.name.trim();
  const email = body.email.trim();
  const subject = body.subject?.trim() ?? "";
  const message = body.message.trim();

  // Best-effort links for the support inbox; neither is shown to the visitor.
  const token = `${subject} ${message}`.match(BOOKING_TOKEN)?.[0]?.toUpperCase();
  const [user, appointment] = await Promise.all([
    prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true },
    }),
    token ? prisma.appointment.findUnique({ where: { token }, select: { id: true } }) : null,
  ]);

  const ticket = await prisma.supportTicket.create({
    data: {
      source: "CONTACT_FORM",
      name,
      email,
      userId: user?.id ?? null,
      appointmentId: appointment?.id ?? null,
      subject: subject || "New message",
      category: appointment ? "BOOKING" : "OTHER",
      messages: { create: { authorType: "CUSTOMER", authorId: user?.id ?? null, body: message } },
    },
    select: { number: true },
  });

  const inbox = config.email.contactInbox?.trim();
  if (!inbox) return { ticketNumber: ticket.number };

  const sentAt = new Date().toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });

  const html = emailLayout({
    heading: "New contact form message",
    badge: { text: `Ticket #${ticket.number}`, tone: "info" },
    preheader: `${name}: ${message.replace(/\s+/g, " ").slice(0, 120)}`,
    body: `${detailsTable(
      [
        ["Name", escapeHtml(name)],
        ["Email", escapeHtml(email)],
        ["Subject", escapeHtml(subject || "—")],
        ["Sent", `${escapeHtml(sentAt)} (Asia/Dhaka)`],
        ["IP", escapeHtml(ip), { mono: true }],
      ],
      { title: "From" },
    )}
      ${quote(escapeMultiline(message))}
      ${button(`${config.frontend_url}/dashboard/admin/support`, "Open in the back office")}
      ${paragraph(`Answer from the back office (Support &rarr; #${ticket.number}) so the reply is tracked.`, {
        muted: true,
        small: true,
      })}`,
  });

  const emailSubject = `[#${ticket.number}] Contact: ${subject || "New message"} (from ${name})`.replace(
    /[\r\n]+/g,
    " ",
  );

  // sendEmail never throws and logs a failure; the ticket is already stored.
  await sendEmail(inbox, emailSubject, html, { replyTo: email });

  return { ticketNumber: ticket.number };
};

export const ContactService = {
  sendContactMessage,
};
