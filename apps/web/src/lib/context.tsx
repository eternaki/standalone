'use client';

import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import type { StandaloneWallet, PendingOperation } from '@standalone/core';
import {
  isVaultInitialized,
  initializeVault,
  unlockVault,
  getVault,
  saveVault,
  lockVault,
} from './vault';

interface AppState {
  isInitialized: boolean;
  isUnlocked: boolean;
  wallets: StandaloneWallet[];
  setup: (password: string) => Promise<void>;
  unlock: (password: string) => Promise<void>;
  lock: () => void;
  addWallet: (wallet: StandaloneWallet) => Promise<void>;
  updateWallet: (id: string, updates: Partial<StandaloneWallet>) => Promise<void>;
  removeWallet: (id: string) => Promise<void>;
  refreshWallets: () => void;
  pendingOperations: PendingOperation[];
  addPendingOperation: (op: PendingOperation) => Promise<void>;
  updatePendingOperation: (id: string, updates: Partial<PendingOperation>) => Promise<void>;
  removePendingOperation: (id: string) => Promise<void>;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [wallets, setWallets] = useState<StandaloneWallet[]>([]);
  const [pendingOperations, setPendingOperations] = useState<PendingOperation[]>([]);

  const isInitialized = typeof window !== 'undefined' && isVaultInitialized();

  const setup = useCallback(async (password: string) => {
    await initializeVault(password);
    setIsUnlocked(true);
    setWallets([]);
    setPendingOperations([]);
  }, []);

  const unlock = useCallback(async (password: string) => {
    const vault = await unlockVault(password);
    setIsUnlocked(true);
    setWallets(vault.wallets);
    setPendingOperations(vault.pendingOperations || []);
  }, []);

  const lock = useCallback(() => {
    lockVault();
    setIsUnlocked(false);
    setWallets([]);
    setPendingOperations([]);
  }, []);

  const addWallet = useCallback(async (wallet: StandaloneWallet) => {
    const vault = getVault();
    vault.wallets.push(wallet);
    await saveVault();
    setWallets([...vault.wallets]);
  }, []);

  const updateWallet = useCallback(
    async (id: string, updates: Partial<StandaloneWallet>) => {
      const vault = getVault();
      const idx = vault.wallets.findIndex((w) => w.id === id);
      if (idx === -1) throw new Error('Wallet not found');
      vault.wallets[idx] = { ...vault.wallets[idx], ...updates };
      await saveVault();
      setWallets([...vault.wallets]);
    },
    [],
  );

  const removeWallet = useCallback(async (id: string) => {
    const vault = getVault();
    vault.wallets = vault.wallets.filter((w) => w.id !== id);
    await saveVault();
    setWallets([...vault.wallets]);
  }, []);

  const addPendingOperation = useCallback(async (op: PendingOperation) => {
    const vault = getVault();
    vault.pendingOperations.push(op);
    await saveVault();
    setPendingOperations([...vault.pendingOperations]);
  }, []);

  const updatePendingOperation = useCallback(
    async (id: string, updates: Partial<PendingOperation>) => {
      const vault = getVault();
      const idx = vault.pendingOperations.findIndex((o) => o.id === id);
      if (idx === -1) throw new Error('Operation not found');
      vault.pendingOperations[idx] = { ...vault.pendingOperations[idx], ...updates };
      await saveVault();
      setPendingOperations([...vault.pendingOperations]);
    },
    [],
  );

  const removePendingOperation = useCallback(async (id: string) => {
    const vault = getVault();
    vault.pendingOperations = vault.pendingOperations.filter((o) => o.id !== id);
    await saveVault();
    setPendingOperations([...vault.pendingOperations]);
  }, []);

  const refreshWallets = useCallback(() => {
    const vault = getVault();
    setWallets([...vault.wallets]);
  }, []);

  return (
    <AppContext.Provider
      value={{
        isInitialized,
        isUnlocked,
        wallets,
        setup,
        unlock,
        lock,
        addWallet,
        updateWallet,
        removeWallet,
        refreshWallets,
        pendingOperations,
        addPendingOperation,
        updatePendingOperation,
        removePendingOperation,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppState {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
