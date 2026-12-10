import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcryptjs';
import { randomInt } from 'crypto';
import { Model } from 'mongoose';
import { MailService } from '../mail/mail.service.js';
import { UserDocument } from '../users/schemas/user.schema.js';
import { UsersService } from '../users/users.service.js';
import {
  MAX_OTP_ATTEMPTS,
  OTP_TTL_MS,
  RESEND_COOLDOWN_MS,
} from './auth.constants.js';
import type {
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResendOtpDto,
  ResetPasswordDto,
  VerifyOtpDto,
} from './dto/auth.schemas.js';
import { Otp, OtpDocument, OtpPurpose } from './schemas/otp.schema.js';

const BCRYPT_ROUNDS = 10;
// Compared against when the email doesn't exist, so response time doesn't
// reveal whether an account exists.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly users: UsersService,
    private readonly mail: MailService,
    private readonly jwt: JwtService,
    @InjectModel(Otp.name) private readonly otpModel: Model<OtpDocument>,
  ) {}

  toPublicUser(user: UserDocument) {
    return { id: user.id as string, name: user.name, email: user.email };
  }

  // ---------- Register ----------
  async register(dto: RegisterDto) {
    if (await this.users.findByEmail(dto.email)) {
      throw new ConflictException('This email is already registered');
    }
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    try {
      await this.users.create({
        name: dto.name,
        email: dto.email,
        passwordHash,
      });
    } catch (err) {
      // Unique index caught a race between two simultaneous registrations.
      if ((err as { code?: number }).code === 11000) {
        throw new ConflictException('This email is already registered');
      }
      throw err;
    }
    return { message: 'Account created. You can now log in.' };
  }

  // ---------- Login step 1: password, then email an OTP ----------
  async login(dto: LoginDto) {
    const user = await this.users.findByEmail(dto.email);
    const valid = await bcrypt.compare(
      dto.password,
      user?.passwordHash ?? DUMMY_HASH,
    );
    if (!user || !valid) {
      throw new UnauthorizedException('Invalid email or password');
    }
    // If an active code was sent less than 60s ago we don't send another;
    // the user simply enters the one they already have (unless it's locked).
    const result = await this.issueOtp(user, 'login');
    if (!result.sent && result.locked) {
      throw new HttpException(
        {
          message: `Please wait ${result.retryAfter}s before requesting another code`,
          retryAfter: result.retryAfter,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return {
      message: 'Verification code sent to your email',
      email: user.email,
    };
  }

  // ---------- Login step 2: verify OTP, return a session token ----------
  async verifyLoginOtp(dto: VerifyOtpDto) {
    const user = await this.users.findByEmail(dto.email);
    if (!user) throw new BadRequestException('Invalid or expired code');

    await this.consumeOtp(user, 'login', dto.code);

    const token = await this.jwt.signAsync({ sub: user.id, email: user.email });
    return { token, user: this.toPublicUser(user) };
  }

  // ---------- Resend ----------
  async resendOtp(dto: ResendOtpDto) {
    const generic = {
      message: 'If the account exists, a new code has been sent.',
    };
    const user = await this.users.findByEmail(dto.email);
    if (!user) return generic;

    const result = await this.issueOtp(user, dto.purpose);
    if (!result.sent) {
      throw new HttpException(
        {
          message: `Please wait ${result.retryAfter}s before requesting another code`,
          retryAfter: result.retryAfter,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return generic;
  }

  // ---------- Forgot / reset password ----------
  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.users.findByEmail(dto.email);
    if (user) await this.issueOtp(user, 'reset');
    // Same response whether or not the email exists (no account enumeration).
    return { message: 'If the account exists, a reset code has been sent.' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.users.findByEmail(dto.email);
    if (!user) throw new BadRequestException('Invalid or expired code');

    await this.consumeOtp(user, 'reset', dto.code); // verified BEFORE changing anything

    const passwordHash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);
    await this.users.updatePassword(user._id, passwordHash);
    await this.otpModel.deleteMany({ userId: user._id }); // invalidate any other codes
    return { message: 'Password updated. You can now log in.' };
  }

  async getProfile(userId: string) {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException('Account no longer exists');
    return this.toPublicUser(user);
  }

  // ======================= OTP helpers =======================

  /** Creates and emails a new code unless one was sent within the cooldown. */
  private async issueOtp(
    user: UserDocument,
    purpose: OtpPurpose,
  ): Promise<{ sent: boolean; retryAfter: number; locked?: boolean }> {
    const existing = await this.otpModel.findOne({ userId: user._id, purpose });
    if (existing && !existing.usedAt) {
      const elapsed = Date.now() - existing.lastSentAt.getTime();
      if (elapsed < RESEND_COOLDOWN_MS) {
        return {
          sent: false,
          retryAfter: Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000),
          locked: existing.attempts >= MAX_OTP_ATTEMPTS,
        };
      }
    }

    // Cryptographically secure 6-digit code (not Math.random).
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const codeHash = await bcrypt.hash(code, BCRYPT_ROUNDS);
    const now = new Date();

    // Upsert replaces any older code, so only the newest one is ever valid.
    await this.otpModel.findOneAndUpdate(
      { userId: user._id, purpose },
      {
        codeHash,
        expiresAt: new Date(now.getTime() + OTP_TTL_MS),
        attempts: 0,
        usedAt: null,
        lastSentAt: now,
      },
      { upsert: true },
    );

    try {
      await this.mail.sendOtp(user.email, user.name, code, purpose);
    } catch (err) {
      this.logger.error(
        `Failed to send ${purpose} OTP to ${user.email}`,
        err instanceof Error ? err.stack : String(err),
      );
      await this.otpModel.deleteOne({ userId: user._id, purpose });
      throw new ServiceUnavailableException(
        'Could not send the email. Please try again.',
      );
    }
    return { sent: true, retryAfter: RESEND_COOLDOWN_MS / 1000 };
  }

  /** Validates a code. Throws unless it is correct, unexpired, unused and under the attempt limit. */
  private async consumeOtp(
    user: UserDocument,
    purpose: OtpPurpose,
    code: string,
  ) {
    // Count the attempt BEFORE comparing, atomically. Parallel guesses cannot
    // exceed the limit because each one must claim an attempt first.
    const otp = await this.otpModel.findOneAndUpdate(
      {
        userId: user._id,
        purpose,
        usedAt: null,
        expiresAt: { $gt: new Date() },
        attempts: { $lt: MAX_OTP_ATTEMPTS },
      },
      { $inc: { attempts: 1 } },
      { returnDocument: 'after' },
    );
    if (!otp) {
      throw new BadRequestException(
        'Invalid, expired or locked code. Please request a new one.',
      );
    }

    const match = await bcrypt.compare(code, otp.codeHash);
    if (!match) {
      const left = MAX_OTP_ATTEMPTS - otp.attempts;
      throw new BadRequestException(
        left > 0
          ? `Incorrect code. ${left} attempt${left === 1 ? '' : 's'} left.`
          : 'Too many incorrect attempts. Please request a new code.',
      );
    }

    // Single use: only one request can flip usedAt from null.
    const claimed = await this.otpModel.findOneAndUpdate(
      { _id: otp._id, usedAt: null },
      { usedAt: new Date() },
    );
    if (!claimed) throw new BadRequestException('Invalid or expired code');
  }
}
