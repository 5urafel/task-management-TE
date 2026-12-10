import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DateTime } from 'luxon';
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
  private readonly zone: string;
  private readonly appUrl: string;

  constructor(config: ConfigService) {
    this.from = config.getOrThrow<string>('MAIL_FROM');
    this.zone = config.get<string>('APP_TIMEZONE', 'Africa/Addis_Ababa');
    this.appUrl = config.getOrThrow<string>('FRONTEND_URL').replace(/\/+$/, '');
    this.transporter = nodemailer.createTransport({
      host: config.getOrThrow<string>('MAIL_HOST'),
      port: config.getOrThrow<number>('MAIL_PORT'),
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

  async sendTaskReminder(
    to: string,
    name: string,
    title: string,
    deadline: Date,
  ) {
    const when = this.formatDeadline(deadline);
    const remaining = this.formatRemaining(deadline);
    // Strip line breaks so a task title can never inject extra email headers.
    const subject = `Task due soon: ${title}`.replace(/[\r\n]+/g, ' ');
    const link = `${this.appUrl}/tasks`;

    const text = `Hi ${name},\n\nYour task "${title}" is due in about ${remaining}.\n\nDeadline: ${when}\n\nOpen your tasks: ${link}\n\nYou will receive only one reminder for this deadline.`;
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:480px">
        <p>Hi ${escapeHtml(name)},</p>
        <p>Your task is due in about <strong>${remaining}</strong>:</p>
        <p style="font-size:20px;font-weight:bold;margin:12px 0">${escapeHtml(title)}</p>
        <p><strong>Deadline:</strong> ${escapeHtml(when)}</p>
        <p><a href="${link}" style="color:#2563eb">Open your tasks</a></p>
        <p style="color:#666;font-size:12px">You will receive only one reminder for this deadline.</p>
      </div>`;
    await this.send(to, subject, text, html);
  }

  /** "Fri, 11 Dec 2026, 12:00 (Africa/Addis_Ababa, UTC+03:00)" */
  private formatDeadline(deadline: Date): string {
    const dt = DateTime.fromJSDate(deadline).setZone(this.zone);
    return `${dt.toFormat('ccc, dd LLL yyyy, HH:mm')} (${this.zone}, UTC${dt.toFormat('ZZ')})`;
  }

  /** "5h 12m" or "40 min" */
  private formatRemaining(deadline: Date): string {
    const minutes = Math.max(
      1,
      Math.round((deadline.getTime() - Date.now()) / 60_000),
    );
    if (minutes < 60) return `${minutes} min`;
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  }
}
