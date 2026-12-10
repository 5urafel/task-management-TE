import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import type { AuthUser } from '../common/types/auth-user.js';
import { AUTH_COOKIE, SESSION_SECONDS } from './auth.constants.js';
import { AuthService } from './auth.service.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendOtpSchema,
  resetPasswordSchema,
  verifyOtpSchema,
} from './dto/auth.schemas.js';
import type {
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResendOtpDto,
  ResetPasswordDto,
  VerifyOtpDto,
} from './dto/auth.schemas.js';

@Controller('auth')
@Throttle({ default: { limit: 30, ttl: 60_000 } }) // stricter than the global limit
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  private get cookieOptions(): CookieOptions {
    return {
      httpOnly: true, // JavaScript cannot read it (protects against XSS theft)
      secure: this.config.get('NODE_ENV') === 'production', // HTTPS only in prod
      sameSite: 'lax', // fine because the Next.js proxy makes it first-party
      path: '/',
    };
  }

  @Post('register')
  register(@Body(new ZodValidationPipe(registerSchema)) body: RegisterDto) {
    return this.auth.register(body);
  }

  @Post('login')
  @HttpCode(200)
  login(@Body(new ZodValidationPipe(loginSchema)) body: LoginDto) {
    return this.auth.login(body);
  }

  @Post('verify-otp')
  @HttpCode(200)
  async verifyOtp(
    @Body(new ZodValidationPipe(verifyOtpSchema)) body: VerifyOtpDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { token, user } = await this.auth.verifyLoginOtp(body);
    res.cookie(AUTH_COOKIE, token, {
      ...this.cookieOptions,
      maxAge: SESSION_SECONDS * 1000,
    });
    return { user };
  }

  @Post('resend-otp')
  @HttpCode(200)
  resendOtp(@Body(new ZodValidationPipe(resendOtpSchema)) body: ResendOtpDto) {
    return this.auth.resendOtp(body);
  }

  @Post('forgot-password')
  @HttpCode(200)
  forgotPassword(
    @Body(new ZodValidationPipe(forgotPasswordSchema)) body: ForgotPasswordDto,
  ) {
    return this.auth.forgotPassword(body);
  }

  @Post('reset-password')
  @HttpCode(200)
  resetPassword(
    @Body(new ZodValidationPipe(resetPasswordSchema)) body: ResetPasswordDto,
  ) {
    return this.auth.resetPassword(body);
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(AUTH_COOKIE, this.cookieOptions);
    return { message: 'Logged out' };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() user: AuthUser) {
    return { user: await this.auth.getProfile(user.id) };
  }
}
