import "reflect-metadata";
import fs from "fs";
import path from "path";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { MailBackendModule } from "./mail-backend/mail-backend.module";

const DEFAULT_PORT = 4011;

function loadEnvFile() {
  const candidates = [
    path.join(process.cwd(), ".env"),
    path.join(__dirname, ".env"),
    path.join(__dirname, "..", ".env"),
  ];

  const envPath = candidates.find((candidate) => fs.existsSync(candidate));
  if (!envPath) return;

  const content = fs.readFileSync(envPath, "utf8");
  content.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const idx = trimmed.indexOf("=");
    if (idx === -1) return;
    const key = trimmed.slice(0, idx).trim();
    const value = trimmed.slice(idx + 1).trim();
    if (!process.env[key]) {
      process.env[key] = value;
    }
  });
}

async function bootstrap() {
  loadEnvFile();

  const app =
    await NestFactory.create<NestExpressApplication>(MailBackendModule);

  app.enableCors({
    origin: process.env.MAIL_BACKEND_CORS_ORIGIN || "*",
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  });

  app.useBodyParser("json", { limit: "1mb" });

  const port = Number(process.env.MAIL_BACKEND_PORT || DEFAULT_PORT);
  await app.listen(port);
  console.log(`Mail backend listening on port ${port}`);
}

bootstrap();
