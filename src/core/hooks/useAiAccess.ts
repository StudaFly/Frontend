import { useSessionStore } from '@/core/auth/sessionStore';

/** AI content is a Premium feature: true when the signed-in account has an active Premium. */
export function useAiAccess(): boolean {
    return useSessionStore((state) => state.user?.premium?.active ?? false);
}
