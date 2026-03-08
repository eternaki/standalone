import { encrypt, decrypt } from '@standalone/core';
import type { StandaloneWallet, PendingOperation } from '@standalone/core';

const VAULT_KEY = 'standalone_vault';
const SALT_KEY = 'standalone_salt';
const CHECK_KEY = 'standalone_check';
const CHECK_VALUE = 'standalone-password-check';

interface Vault {
  wallets: StandaloneWallet[];
  pendingOperations: PendingOperation[];
}

let cachedVault: Vault | null = null;
let cachedPassword: string | null = null;

export function isVaultInitialized(): boolean {
  return localStorage.getItem(CHECK_KEY) !== null;
}

export async function initializeVault(password: string): Promise<void> {
  const checkEncrypted = await encrypt(CHECK_VALUE, password);
  localStorage.setItem(CHECK_KEY, JSON.stringify(checkEncrypted));
  localStorage.setItem(SALT_KEY, checkEncrypted.salt);

  const emptyVault: Vault = { wallets: [], pendingOperations: [] };
  const vaultEncrypted = await encrypt(JSON.stringify(emptyVault), password);
  localStorage.setItem(VAULT_KEY, JSON.stringify(vaultEncrypted));

  cachedPassword = password;
  cachedVault = emptyVault;
}

export async function unlockVault(password: string): Promise<Vault> {
  const checkRaw = localStorage.getItem(CHECK_KEY);
  if (!checkRaw) throw new Error('Vault not initialized');

  try {
    const checkData = JSON.parse(checkRaw);
    const result = await decrypt(checkData, password);
    if (result !== CHECK_VALUE) throw new Error('Wrong password');
  } catch {
    throw new Error('Wrong password');
  }

  const vaultRaw = localStorage.getItem(VAULT_KEY);
  if (!vaultRaw) throw new Error('Vault data missing');

  const vaultData = JSON.parse(vaultRaw);
  const vaultJson = await decrypt(vaultData, password);
  const vault: Vault = JSON.parse(vaultJson);

  if (!vault.pendingOperations) {
    vault.pendingOperations = [];
  }

  cachedPassword = password;
  cachedVault = vault;

  return vault;
}

export function getVault(): Vault {
  if (!cachedVault) throw new Error('Vault is locked');
  return cachedVault;
}

export async function saveVault(): Promise<void> {
  if (!cachedVault || !cachedPassword) throw new Error('Vault is locked');

  const vaultEncrypted = await encrypt(
    JSON.stringify(cachedVault),
    cachedPassword,
  );
  localStorage.setItem(VAULT_KEY, JSON.stringify(vaultEncrypted));
}

export function lockVault(): void {
  cachedVault = null;
  cachedPassword = null;
}
