import { Module } from "@nestjs/common";
import { MailBackendController } from "./mail-backend.controller";
import { MailBackendService } from "./mail-backend.service";

@Module({
  controllers: [MailBackendController],
  providers: [MailBackendService],
  exports: [MailBackendService],
})
export class MailBackendModule {}
