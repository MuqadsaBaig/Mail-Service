export type ExpertMailPayload = {
  toEmail: string;
  fromEmail: string;
  fromName: string;
  subject: string;
  message: string;
  replyTo: string;
};

export type ExpertMailParseResult = ExpertMailPayload | { error: string };

function sanitizeHeader(value: unknown) {
  return String(value || "")
    .replace(/[\r\n]+/g, " ")
    .trim();
}

export function parseExpertMailPayload(
  body: Record<string, unknown>,
): ExpertMailParseResult {
  const toEmail = sanitizeHeader(body?.toEmail);
  const fromEmail = sanitizeHeader(body?.fromEmail);
  const subject = sanitizeHeader(body?.subject);
  const message = body?.message ? String(body.message) : "";

  if (!toEmail || !fromEmail || !subject || !message) {
    return { error: "Missing required fields." };
  }

  const fromName = sanitizeHeader(body?.fromName || fromEmail);
  const replyTo = sanitizeHeader(
    body?.replyTo || `"${fromName}" <${fromEmail}>`,
  );

  return {
    toEmail,
    fromEmail,
    fromName,
    subject,
    message,
    replyTo,
  };
}
