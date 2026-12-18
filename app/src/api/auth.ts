import { request } from './client';

export type User = {
  id: string;
  fullName: string;
  phone: string | null;
  email: string | null;
  role: 'USER' | 'ADMIN';
  phoneVerifiedAt: string | null;
};

export type Session = {
  accessToken: string;
  refreshToken: string;
  user: User;
};

export const authApi = {
  register: (body: {
    fullName: string;
    phone: string;
    email?: string;
    password: string;
  }) => request<{ user: User }>('/auth/register', body),
  verifyPhone: (phone: string, code: string) =>
    request<{ verified: boolean }>('/auth/verify-phone', { phone, code }),
  resendOtp: (
    phone: string,
    purpose: 'PHONE_VERIFY' | 'PASSWORD_RESET',
  ) => request<{ sent: boolean }>('/auth/resend-otp', { phone, purpose }),
  login: (phone: string, password: string) =>
    request<Session>('/auth/login', { phone, password }),
  refresh: (refreshToken: string) =>
    request<Session>('/auth/refresh', { refreshToken }),
  logout: (refreshToken: string) =>
    request<{ loggedOut: boolean }>('/auth/logout', { refreshToken }),
  forgotPassword: (phone: string) =>
    request<{ sent: boolean }>('/auth/forgot-password', { phone }),
  resetPassword: (phone: string, code: string, newPassword: string) =>
    request<{ reset: boolean }>('/auth/reset-password', {
      phone,
      code,
      newPassword,
    }),
  google: (idToken: string) =>
    request<Session>('/auth/google', { idToken }),
  facebook: (accessToken: string) =>
    request<Session>('/auth/facebook', { accessToken }),
};
