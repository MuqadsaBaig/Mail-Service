export type ScreeningMailPayload = {
  toEmail: string;
  fromEmail: string;
  fromName: string;
  subject: string;
  message: string;
  screeningLink: string;
  expertName: string;
  projectTitle: string;
  replyTo: string;
};

export type ScreeningMailParseResult = ScreeningMailPayload | { error: string };

function sanitizeHeader(value: unknown) {
  return String(value || "")
    .replace(/[\r\n]+/g, " ")
    .trim();
}

export function parseScreeningMailPayload(
  body: Record<string, unknown>,
): ScreeningMailParseResult {
  const toEmail = sanitizeHeader(body?.toEmail);
  const fromEmail = sanitizeHeader(body?.fromEmail);
  const fromName = sanitizeHeader(body?.fromName || fromEmail);
  const subject = sanitizeHeader(body?.subject);
  const message = body?.message ? String(body.message) : "";
  const screeningLink = body?.screeningLink ? String(body.screeningLink) : "";
  const expertName = body?.expertName ? String(body.expertName) : "";
  const projectTitle = body?.projectTitle ? String(body.projectTitle) : "";
  const replyTo = sanitizeHeader(
    body?.replyTo || `"${fromName}" <${fromEmail}>`,
  );

  if (!toEmail || !fromEmail) {
    return { error: "Missing required fields." };
  }

  if (!message && !screeningLink) {
    return { error: "Message or screeningLink is required." };
  }

  return {
    toEmail,
    fromEmail,
    fromName,
    subject,
    message,
    screeningLink,
    expertName,
    projectTitle,
    replyTo,
  };
}
