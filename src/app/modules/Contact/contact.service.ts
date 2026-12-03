import config from "../../../config";
import prisma from "../../shared/prisma";
import { sendEmail } from "../../utils/emailSender";
import { getContactInboxTemplate } from "../../utils/emailTemplates";
import { ContactMessage } from "./contact.validation";

/** A booking code quoted anywhere in the message, e.g. "TKN-EYCES". */
const BOOKING_TOKEN = /\bTKN-[A-Z0-9]{4,8}\b/i;

/**
 * Stores a message from the public contact form as a support ticket (its first
 * message is the visitor's text), then forwards it to CONTACT_INBOX when that
 * is set. The ticket is the record: an unset inbox or a failed email still
 * answers success. The template escapes every value the visitor typed.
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

  const html = getContactInboxTemplate({
    ticketNumber: ticket.number,
    name,
    email,
    subject,
    message,
    sentAt,
    ip,
    supportUrl: `${config.frontend_url}/dashboard/admin/support`,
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
