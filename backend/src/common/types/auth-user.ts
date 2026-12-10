import type { Request } from 'express';

export interface AuthUser {
  id: string;
  email: string;
}

export type AuthRequest = Request & { user?: AuthUser };
