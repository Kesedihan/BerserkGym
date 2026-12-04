import { AxiosError, type AxiosResponse } from 'axios';
import { describe, expect, it, vi } from 'vitest';
import { api, performRefreshRequest } from './api';
import { useAuth } from './auth-store';
import type { AuthResponse } from '@/types/api';

const response: AuthResponse = {
  accessToken: 'access-new',
  refreshToken: 'refresh-new',
  expiresIn: 1200,
  user: {
    id: 1,
    memberCode: 'BG-0001',
    fullName: 'Atleta',
    nickname: 'Atleta',
    initials: 'A',
    avatarUrl: null,
    role: 'USER',
    athleteAccess: true,
  },
};

function httpError(status: number): AxiosError {
  const error = new AxiosError(`HTTP ${status}`);
  error.response = { status } as AxiosResponse;
  return error;
}

describe('performRefreshRequest', () => {
  it('clears the session only for an explicit 401', async () => {
    const clear = vi.fn();
    const onOffline = vi.fn();
    const result = await performRefreshRequest(
      'refresh-old',
      true,
      async () => { throw httpError(401); },
      vi.fn(),
      clear,
      onOffline,
    );

    expect(result).toBeNull();
    expect(clear).toHaveBeenCalledOnce();
    expect(onOffline).not.toHaveBeenCalled();
  });

  it('clears the session for an explicit 403 refresh rejection', async () => {
    const clear = vi.fn();
    const result = await performRefreshRequest(
      'refresh-old',
      true,
      async () => { throw httpError(403); },
      vi.fn(),
      clear,
      vi.fn(),
    );

    expect(result).toBeNull();
    expect(clear).toHaveBeenCalledOnce();
  });

  it('preserves the session and reports offline on transport failure', async () => {
    const clear = vi.fn();
    const onOffline = vi.fn();
    const result = await performRefreshRequest(
      'refresh-old',
      true,
      async () => { throw new AxiosError('Network Error'); },
      vi.fn(),
      clear,
      onOffline,
    );

    expect(result).toBeNull();
    expect(clear).not.toHaveBeenCalled();
    expect(onOffline).toHaveBeenCalledOnce();
  });

  it('preserves the session and reports a temporary server failure', async () => {
    const clear = vi.fn();
    const onOffline = vi.fn();
    const result = await performRefreshRequest(
      'refresh-old',
      true,
      async () => { throw httpError(503); },
      vi.fn(),
      clear,
      onOffline,
    );

    expect(result).toBeNull();
    expect(clear).not.toHaveBeenCalled();
    expect(onOffline).toHaveBeenCalledOnce();
  });

  it('updates the stored session after successful refresh', async () => {
    const setSession = vi.fn();
    const result = await performRefreshRequest(
      'refresh-old',
      false,
      async () => response,
      setSession,
      vi.fn(),
      vi.fn(),
    );

    expect(result).toBe('access-new');
    expect(setSession).toHaveBeenCalledWith(response, false);
  });
});

describe('protected request authorization', () => {
  it('clears a stale session after a 401 when no refresh token is available', async () => {
    const previous = useAuth.getState();
    useAuth.setState({
      accessToken: 'stale-access',
      refreshToken: null,
      user: response.user,
      rememberMe: true,
    });

    try {
      const adapter = vi.fn(async (config) => {
        const error = new AxiosError('HTTP 401', 'ERR_BAD_REQUEST', config);
        error.response = {
          status: 401,
          statusText: 'Unauthorized',
          headers: {},
          config,
          data: {},
        } as AxiosResponse;
        throw error;
      });

      await expect(api.get('/me', { adapter })).rejects.toMatchObject({ response: { status: 401 } });
      expect(useAuth.getState().user).toBeNull();
      expect(useAuth.getState().accessToken).toBeNull();
    } finally {
      useAuth.setState({
        accessToken: previous.accessToken,
        refreshToken: previous.refreshToken,
        user: previous.user,
        rememberMe: previous.rememberMe,
      });
    }
  });
});
