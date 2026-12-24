'use client';

import { io } from 'socket.io-client';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

const ACCESS_KEY = 'billerpay_access_token';
const REFRESH_KEY = 'billerpay_refresh_token';

export interface AuthUser {
  id: number;
  username: string;
  nama: string;
  role: 'SUPERVISOR' | 'ADMIN' | 'PEGAWAI';
  jabatanId?: number | null;
  isActive: boolean;
}

interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
}

const resolveRoute = (path: string) => path;

const channel =
  typeof window !== 'undefined' && 'BroadcastChannel' in window
    ? new BroadcastChannel('billerpay-auth')
    : null;

if (channel) {
  channel.onmessage = (event) => {
    const data = event.data;

    if (data.type === 'TOKENS_UPDATED') {
      sessionStorage.setItem(ACCESS_KEY, data.accessToken);
      sessionStorage.setItem(REFRESH_KEY, data.refreshToken);
    }

    if (data.type === 'SESSION_REVOKED') {
      clearTokens();
      window.location.assign(resolveRoute('/login'));
    }
  };
}

export function getAccessToken() {
  return sessionStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken() {
  return sessionStorage.getItem(REFRESH_KEY);
}

export function saveTokens(tokens: TokenResponse) {
  sessionStorage.setItem(ACCESS_KEY, tokens.accessToken);
  sessionStorage.setItem(REFRESH_KEY, tokens.refreshToken);

  channel?.postMessage({
    type: 'TOKENS_UPDATED',
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
}

export function clearTokens() {
  sessionStorage.removeItem(ACCESS_KEY);
  sessionStorage.removeItem(REFRESH_KEY);
}

export async function login(username: string, password: string) {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message ?? 'Login failed');
  }

  saveTokens(data);

  return data.user as AuthUser;
}

async function refreshTokens(): Promise<boolean> {
  const refreshToken = getRefreshToken();

  if (!refreshToken) {
    return false;
  }

  const performRefresh = async () => {
    const latestRefreshToken = getRefreshToken();

    if (!latestRefreshToken) {
      return false;
    }

    const response = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        refreshToken: latestRefreshToken,
      }),
    });

    if (!response.ok) {
      return false;
    }

    const tokens = await response.json();
    saveTokens(tokens);

    return true;
  };

  try {
    if ('locks' in navigator) {
      return await navigator.locks.request(
        'billerpay-refresh-lock',
        performRefresh,
      );
    }

    return await performRefresh();
  } catch {
    return false;
  }
}

export async function apiFetch(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  const send = () => {
    const headers = new Headers(options.headers);
    const accessToken = getAccessToken();

    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`);
    }

    return fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });
  };

  let response = await send();

  if (response.status === 401 && path !== '/auth/refresh') {
    const refreshed = await refreshTokens();

    if (refreshed) {
      response = await send();
    } else {
      clearTokens();
      window.location.assign(resolveRoute('/login'));
    }
  }

  return response;
}

export async function getMe(): Promise<AuthUser> {
  const response = await apiFetch('/auth/me');

  if (!response.ok) {
    throw new Error('Unable to get authenticated user');
  }

  return response.json();
}

export async function logout() {
  const refreshToken = getRefreshToken();

  try {
    if (refreshToken) {
      await fetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });
    }
  } finally {
    clearTokens();

    channel?.postMessage({
      type: 'SESSION_REVOKED',
    });
  }
}

export function connectAuthSocket() {
  const accessToken = getAccessToken();

  if (!accessToken) {
    return null;
  }

  const socket = io(`${API_URL}/auth`, {
    transports: ['websocket'],
    auth: {
      accessToken,
    },
  });

  socket.on('auth.session.replaced', () => {
    clearTokens();

    channel?.postMessage({
      type: 'SESSION_REVOKED',
    });

    window.location.assign(resolveRoute('/login?reason=session-replaced'));
  });

  socket.on('auth.session.revoked', () => {
    clearTokens();

    channel?.postMessage({
      type: 'SESSION_REVOKED',
    });

    window.location.assign(resolveRoute('/login'));
  });

  return socket;
}
