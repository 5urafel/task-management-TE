import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor(config: ConfigService) {
    this.from = config.getOrThrow<string>('MAIL_FROM');
    const port = config.getOrThrow<number>('MAIL_PORT');
    this.transporter = nodemailer.createTransport({
      host: config.getOrThrow<string>('MAIL_HOST'),
      port,
      secure: port === 465,
      auth: {
        user: config.getOrThrow<string>('MAIL_USER'),
        pass: config.getOrThrow<string>('MAIL_PASS'),
      },
    });
  }

  async send(to: string, subject: string, text: string, html: string) {
    await this.transporter.sendMail({
      from: this.from,
      to,
      subject,
      text,
      html,
    });
    this.logger.log(`Email "${subject}" sent to ${to}`);
  }

  async sendOtp(
    to: string,
    name: string,
    code: string,
    purpose: 'login' | 'reset',
  ) {
    const subject =
      purpose === 'login' ? 'Your login code' : 'Your password reset code';
    const intro =
      purpose === 'login'
        ? 'Use this code to finish logging in:'
        : 'Use this code to reset your password:';
    const text = `Hi ${name},\n\n${intro} ${code}\n\nIt expires in 5 minutes and can only be used once. If this wasn't you, ignore this email.`;
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:420px">
        <p>Hi ${escapeHtml(name)},</p>
        <p>${intro}</p>
        <p style="font-size:32px;font-weight:bold;letter-spacing:6px">${code}</p>
        <p>It expires in 5 minutes and can only be used once.</p>
        <p style="color:#666;font-size:12px">If this wasn't you, you can ignore this email.</p>
      </div>`;
    await this.send(to, subject, text, html);
  }
}
