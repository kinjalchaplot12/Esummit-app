/**
 * useAuthActions — what screens call to sign in / sign up.
 * Runs the auth service, then puts the session into the auth store.
 */

import { useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/authStore';
import { authService, type AuthSession, type LoginInput, type RegisterInput } from './authService';

export function useAuthActions() {
  const storeLogin = useAuthStore((s) => s.login);
  const queryClient = useQueryClient();

  const start = useCallback(
    async (pending: Promise<AuthSession>) => {
      const { user, tokens } = await pending;
      await storeLogin(tokens, user);
      // Personalised data (isRegistered, teams) must be reloaded with the token.
      await queryClient.invalidateQueries();
      return user;
    },
    [storeLogin, queryClient],
  );

  return useMemo(
    () => ({
      login: (input: LoginInput) => start(authService.login(input)),
      loginWithGoogle: () => start(authService.loginWithGoogle()),
      loginWithApple: () => start(authService.loginWithApple()),
      /** Creates the account; no session until the email is verified. */
      register: (input: RegisterInput) => authService.register(input),
      resendVerification: authService.resendVerification,
      forgotPassword: authService.forgotPassword,
    }),
    [start],
  );
}
