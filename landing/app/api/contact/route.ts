import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { z } from "zod";

export const runtime = "nodejs";

const contactSchema = z.object({
  name: z.string().min(1).max(80),
  // En el formulario de las páginas nuevas el teléfono es opcional
  phone: z.union([z.string().min(7).max(40), z.literal("")]).optional(),
  email: z.string().email().max(100),
  message: z.string().min(10).max(500),
  time: z.array(z.string()).optional(),
  day: z.array(z.string()).optional(),
  // Campo trampa anti-spam: las personas no lo ven ni lo rellenan
  website: z.string().max(200).optional(),
});

const DEFAULT_RECIPIENTS = "terranovadental573@gmail.com";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function splitEmails(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export async function POST(request: NextRequest) {
  const payload = await request.json().catch(() => null);
  const parsed = contactSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json(
      { status: "ERROR", error: "Invalid payload" },
      { status: 400 },
    );
  }

  if (parsed.data.website) {
    return NextResponse.json({ status: "OK" });
  }

  const { name, email, message, time, day } = parsed.data;
  const phone = parsed.data.phone || "No indicado";
  const fromAddress = email;
  const recipients = splitEmails(
    process.env.CONTACT_EMAIL || DEFAULT_RECIPIENTS,
  );

  const smtpUser = process.env.BREVO_SMTP_LOGIN;
  const smtpKey = process.env.BREVO_SMTP_KEY;

  if (!fromAddress || recipients.length === 0 || !smtpUser || !smtpKey) {
    return NextResponse.json(
      { status: "ERROR", error: "Contact service is not configured" },
      { status: 503 },
    );
  }

  const safeName = escapeHtml(name);
  const safePhone = escapeHtml(phone);
  const safeEmail = escapeHtml(email);
  const safeMessage = escapeHtml(message).replace(/\n/g, "<br />");
  const safeTime = (time ?? []).map(escapeHtml).join(", ") || "No indicado";
  const safeDay = (day ?? []).map(escapeHtml).join(", ") || "No indicado";

  const mail = {
    from: recipients[0], // Use the first recipient as the "from" address for better deliverability
    to: recipients,
    replyTo: email,
    subject: "WEB Terranova - Nuevo mensaje de contacto",
    text: `Name: ${name}\nEmail: ${email}\nPhone: ${phone}\nHorarios: ${time?.join(", ") ?? "No indicado"}\nDias: ${day?.join(", ") ?? "No indicado"}\nMessage: ${message}`,
    html: `
      <p>Name: ${safeName}</p>
      <p>Email: ${safeEmail}</p>
      <p>Phone: ${safePhone}</p>
      <p>Horarios: ${safeTime}</p>
      <p>Dias: ${safeDay}</p>
      <p>Message: ${safeMessage}</p>
    `.trim(),
  };

  try {
    const transportSendInBlue = nodemailer.createTransport({
      host: "smtp-relay.brevo.com",
      port: 587,
      secure: false,
      auth: {
        user: smtpUser,
        pass: smtpKey,
      },
    });

    await transportSendInBlue.sendMail(mail);

    return NextResponse.json({ status: "Message Sent" });
  } catch (error) {
    console.error("Contact email failed", error);

    return NextResponse.json(
      { status: "ERROR", error: "Failed to send" },
      { status: 500 },
    );
  }
}
