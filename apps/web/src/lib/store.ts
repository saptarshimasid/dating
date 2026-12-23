'use client';

import { create } from 'zustand';
import type { Permission } from '@vybeme/config';
import type { SafeUserProfile, WalletSummary } from '@vybeme/types';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone?: 'default' | 'success' | 'error' | 'gift';
}

interface GiftBurst {
  id: string;
  icon: string;
  name: string;
  senderName: string;
}

interface AppState {
  user: (SafeUserProfile & { email?: string }) | null;
  permissions: Permission[];
  accessToken: string | null;
  refreshToken: string | null;
  wallet: WalletSummary | null;
  hydrated: boolean;
  toasts: ToastItem[];
  giftBurst: GiftBurst | null;
  setSession: (payload: {
    user: SafeUserProfile & { email?: string };
    permissions: Permission[];
    accessToken: string;
    refreshToken: string;
    walletSummary?: WalletSummary;
  }) => void;
  updateUser: (user: SafeUserProfile & { email?: string }) => void;
  updateWallet: (wallet: WalletSummary) => void;
  clearSession: () => void;
  hydrate: () => void;
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  triggerGiftBurst: (burst: Omit<GiftBurst, 'id'>) => void;
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  permissions: [],
  accessToken: null,
  refreshToken: null,
  wallet: null,
  hydrated: false,
  toasts: [],
  giftBurst: null,

  setSession: ({ user, permissions, accessToken, refreshToken, walletSummary }) => {
    if (typeof window !== 'undefined') {
      // Session-scoped token cache only; backend remains authoritative for auth & wallet
      sessionStorage.setItem(
        'vybeme_auth',
        JSON.stringify({ user, permissions, accessToken, refreshToken }),
      );
    }
    set({
      user,
      permissions,
      accessToken,
      refreshToken,
      wallet: walletSummary || null,
      hydrated: true,
    });
  },

  updateUser: (user) =>
    set((s) => {
      if (typeof window !== 'undefined' && s.accessToken) {
        sessionStorage.setItem(
          'vybeme_auth',
          JSON.stringify({
            user,
            permissions: s.permissions,
            accessToken: s.accessToken,
            refreshToken: s.refreshToken,
          }),
        );
      }
      return { user };
    }),

  updateWallet: (wallet) => set({ wallet }),

  clearSession: () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('vybeme_auth');
    }
    set({ user: null, permissions: [], accessToken: null, refreshToken: null, wallet: null });
  },

  hydrate: () => {
    if (typeof window === 'undefined') return;
    try {
      const raw = sessionStorage.getItem('vybeme_auth');
      if (raw) {
        const parsed = JSON.parse(raw);
        set({
          user: parsed.user || null,
          permissions: parsed.permissions || [],
          accessToken: parsed.accessToken || null,
          refreshToken: parsed.refreshToken || null,
          hydrated: true,
        });
        return;
      }
    } catch {
      // ignore corrupted sessionStorage
    }
    set({ hydrated: true });
  },

  pushToast: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { ...toast, id }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3800);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  triggerGiftBurst: (burst) => {
    const id = `${Date.now()}`;
    set({ giftBurst: { ...burst, id } });
    setTimeout(() => {
      set((s) => (s.giftBurst?.id === id ? { giftBurst: null } : {}));
    }, 2800);
  },
}));
