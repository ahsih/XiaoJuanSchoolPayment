import { JWTLoginTokenDTO } from './JWTLoginToken.dto';

export interface LoginRequestDTO {
  account: string;
  password: string;
}

export interface ResetPasswordRequestDTO {
  email: string;
  token: string;
  newPassword: string;
}

export interface InvitationCodeDTO {
  id: string;
  code?: string;
  codePrefix: string;
  role: 'Staff' | 'Manager' | 'Student' | 'Agent';
  createdAt: string;
  expiresAt: string;
  usedAt?: string;
  revokedAt?: string;
  status: string;
}

/** 微信扫码登录官网 (2026-12-04): the one-time 小程序码 on the login page. The secret stays in this browser. */
export interface ScanLoginCreatedDTO {
  ticket: string;
  secret: string;
  /** data:image/png;base64 of the code. */
  image: string;
  expiresAt: string;
}

export interface ScanLoginStatusDTO {
  state: 'waiting' | 'scanned' | 'confirmed' | 'cancelled' | 'expired';
  message?: string | null;
  /** Only with confirmed: the same answer as a password login. */
  login?: JWTLoginTokenDTO | null;
}
