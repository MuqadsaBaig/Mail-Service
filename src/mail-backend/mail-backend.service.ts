import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import nodemailer from "nodemailer";
import type { SendMailOptions, Transporter } from "nodemailer";
import { parseScreeningMailPayload } from "./dto/screening-mail.dto";
import { parseExpertMailPayload } from "./dto/expert-mail.dto";

@Injectable()
export class MailBackendService {
  private readonly logger = new Logger(MailBackendService.name);
  private nodemailerTransporter: Transporter | null = null;
  private smtpUser: string | null = null;

  private getNodemailerTransporter() {
    if (this.nodemailerTransporter) {
      return this.nodemailerTransporter;
    }

    const smtpUser = process.env.EMAIL_USER;
    const smtpPass = process.env.EMAIL_PASS;

    if (!smtpUser || !smtpPass) {
      throw new BadRequestException(
        "Email credentials EMAIL_USER, EMAIL_PASS are not configured.",
      );
    }

    this.logger.log(`Setting up Gmail transporter for user: ${smtpUser}`);

    this.smtpUser = smtpUser;
    this.nodemailerTransporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
      tls: {
        rejectUnauthorized: false,
      },
    });

    this.nodemailerTransporter.verify((error) => {
      if (error) {
        this.logger.error("Gmail transporter verification failed:", error);
        throw new BadRequestException(
          `Gmail authentication failed: ${error.message}. Please ensure you are using an App Password, not your regular password.`,
        );
      } else {
        this.logger.log("Gmail transporter is ready to send emails");
      }
    });

    return this.nodemailerTransporter;
  }

  private formatHtmlFromText(message: string) {
    return (message || "").replace(/\n/g, "<br />");
  }

  private escapeHtmlAttribute(value: string) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/'/g, "&#39;");
  }

  private escapeRegExp(value: string) {
    return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  private buildScreeningButtonHtml(screeningLink: string) {
    const safeLink = this.escapeHtmlAttribute(screeningLink);
    return `<a href="${safeLink}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 18px;background-color: rgba(245, 220, 79, 0.95);color:#000000;text-decoration:none;border-radius:6px;font-weight:600;font-family:Arial, sans-serif;white-space:nowrap;">Open Screening Questions</a>`;
  }

  private injectButtonForLink(html: string, screeningLink: string) {
    if (!screeningLink) {
      return html;
    }

    const buttonHtml = this.buildScreeningButtonHtml(screeningLink);
    const linkPattern = new RegExp(this.escapeRegExp(screeningLink), "g");
    let replaced = false;
    return html.replace(linkPattern, () => {
      if (replaced) {
        return "";
      }
      replaced = true;
      return buttonHtml;
    });
  }

  private extractScreeningLink(message: string) {
    const match = String(message || "").match(
      /https?:\/\/[^\s]+\/expert-screening\/[^\s]+/i,
    );
    return match ? match[0] : "";
  }

  private buildScreeningHtml(text: string, screeningLink: string) {
    const html = this.formatHtmlFromText(text);
    return this.injectButtonForLink(html, screeningLink);
  }

  private buildScreeningMessage({
    message,
    screeningLink,
    expertName,
    projectTitle,
  }: {
    message: string;
    screeningLink: string;
    expertName: string;
    projectTitle: string;
  }) {
    const defaultTemplate = `Hi ${expertName || "there"},\n\nPlease complete the screening questions for project "${projectTitle || "this project"}".\n\n{screeningLink}\n\nThank you.`;
    const rawMessage = message?.trim() || defaultTemplate;

    if (rawMessage.includes("{screeningLink}")) {
      return rawMessage.replace(/\{screeningLink\}/g, screeningLink);
    }

    return `${rawMessage}\n\n${screeningLink}`;
  }

  private sanitizeHeader(value: unknown) {
    return String(value || "")
      .replace(/[\r\n]+/g, " ")
      .trim();
  }

  private parseMailPayload(body: Record<string, unknown>) {
    const toEmail = this.sanitizeHeader(body.toEmail);
    const fromEmail = this.sanitizeHeader(body.fromEmail);
    const subject = this.sanitizeHeader(body.subject);
    const text = body.text ? String(body.text) : "";
    const html = body.html ? String(body.html) : "";

    if (!toEmail || !fromEmail || !subject || (!text && !html)) {
      throw new BadRequestException("Missing required fields.");
    }

    const displayName = this.sanitizeHeader(body.fromName || fromEmail);
    const replyTo = this.sanitizeHeader(
      body.replyTo || `"${displayName}" <${fromEmail}>`,
    );

    return {
      toEmail,
      fromEmail,
      subject,
      text,
      html,
      displayName,
      replyTo,
    };
  }

  private async sendWithTransport(options: SendMailOptions) {
    try {
      const transporter = this.getNodemailerTransporter();
      const info = await transporter.sendMail(options);
      return options.messageId || info?.messageId;
    } catch (error) {
      this.logger.error("Failed to send email:", (error as Error)?.message);
      throw new BadRequestException("Failed to send email.");
    }
  }

  async sendGeneric(body: Record<string, unknown>) {
    const payload = this.parseMailPayload(body);

    await this.sendWithTransport({
      from: `${payload.fromEmail} <${this.smtpUser}>`,
      sender: this.smtpUser || undefined,
      to: payload.toEmail,
      subject: payload.subject,
      text: payload.text || undefined,
      html: payload.html || undefined,
      replyTo: payload.replyTo,
    });
    return payload.fromEmail;
  }

  async sendScreening(body: Record<string, unknown>) {
    const payload = parseScreeningMailPayload(body);
    if ("error" in payload) {
      throw new BadRequestException(payload.error);
    }

    const subject =
      payload.subject ||
      `Screening questions for ${payload.projectTitle || "your project"}`;
    const text = this.buildScreeningMessage({
      message: payload.message,
      screeningLink: payload.screeningLink,
      expertName: payload.expertName,
      projectTitle: payload.projectTitle,
    });
    const html = this.buildScreeningHtml(text, payload.screeningLink);

    await this.sendWithTransport({
      from: `${payload.fromEmail} <${this.smtpUser}>`,
      sender: this.smtpUser || undefined,
      to: payload.toEmail,
      subject,
      text,
      html,
      replyTo: payload.replyTo,
    });
    return payload.fromEmail;
  }

  async sendExpert(body: Record<string, unknown>) {
    const payload = parseExpertMailPayload(body);
    if ("error" in payload) {
      throw new BadRequestException(payload.error);
    }

    const screeningLink = this.extractScreeningLink(payload.message);
    const html = this.buildScreeningHtml(payload.message, screeningLink);

    await this.sendWithTransport({
      from: `${payload.fromEmail} <${this.smtpUser}>`,
      sender: this.smtpUser || undefined,
      to: payload.toEmail,
      subject: payload.subject,
      text: payload.message,
      html,
      replyTo: payload.replyTo,
    });
    return payload.fromEmail;
  }
}
