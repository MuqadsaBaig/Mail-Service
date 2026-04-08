import { Body, Controller, Get, Post } from "@nestjs/common";
import { MailBackendService } from "./mail-backend.service";

@Controller()
export class MailBackendController {
  constructor(private readonly mailService: MailBackendService) {}
  
 @Get()
  getHome() {
    return { message: 'Mail backend is running 🚀' };
  }

  @Post("send")
  async send(@Body() body: Record<string, unknown>) {
    const messageId = await this.mailService.sendGeneric(body);
    const fromEmail = typeof body?.fromEmail === "string" ? body.fromEmail : "";
    return { message: "Sent", messageId: fromEmail || messageId };
  }

  @Post("send-screening")
  async sendScreening(@Body() body: Record<string, unknown>) {
    return this.handleScreening(body);
  }

  @Post("mail-backend/send-screening-mail")
  async sendScreeningLegacy(@Body() body: Record<string, unknown>) {
    return this.handleScreening(body);
  }

  @Post("send-expert-email")
  async sendExpert(@Body() body: Record<string, unknown>) {
    return this.handleExpert(body);
  }

  @Post("mail/send-expert-email")
  async sendExpertLegacy(@Body() body: Record<string, unknown>) {
    return this.handleExpert(body);
  }

  private async handleScreening(body: Record<string, unknown>) {
    const messageId = await this.mailService.sendScreening(body);
    const fromEmail = typeof body?.fromEmail === "string" ? body.fromEmail : "";
    return {
      message: "Screening email sent",
      messageId: fromEmail || messageId,
    };
  }

  private async handleExpert(body: Record<string, unknown>) {
    const messageId = await this.mailService.sendExpert(body);
    const fromEmail = typeof body?.fromEmail === "string" ? body.fromEmail : "";
    return { message: "Expert email sent", messageId: fromEmail || messageId };
  }
}
