import { api } from './api';
import { authed } from './session';
import type { Address } from './types';

// Sổ địa chỉ của user (mặc định trước); chưa đăng nhập → login ?next
export const getAddresses = (next: string) => authed(next, (token) => api<Address[]>('/auth/addresses', { token }));
