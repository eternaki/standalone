import { encrypt, decrypt } from './crypto';
import { TRANSFER_CODE_PREFIX } from './types';
import type { TransferPayload } from './types';

function toBase64Url(str: string): string {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  let str = b64.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  return atob(str);
}

export async function sealWallet(
  privateKey: string,
  password: string,
): Promise<string> {
  const encrypted = await encrypt(privateKey, password);

  const payload: TransferPayload = {
    version: 1,
    encrypted: encrypted.encrypted,
    iv: encrypted.iv,
    salt: encrypted.salt,
  };

  const json = JSON.stringify(payload);
  return TRANSFER_CODE_PREFIX + toBase64Url(json);
}

export async function openTransferCode(
  code: string,
  password: string,
): Promise<string> {
  if (!code.startsWith(TRANSFER_CODE_PREFIX)) {
    throw new Error('Invalid transfer code');
  }

  const b64 = code.slice(TRANSFER_CODE_PREFIX.length);
  const json = fromBase64Url(b64);
  const payload: TransferPayload = JSON.parse(json);

  if (payload.version !== 1) {
    throw new Error(`Unsupported transfer code version: ${payload.version}`);
  }

  return decrypt(
    { encrypted: payload.encrypted, iv: payload.iv, salt: payload.salt },
    password,
  );
}

export function isValidTransferCode(code: string): boolean {
  try {
    if (!code.startsWith(TRANSFER_CODE_PREFIX)) return false;
    const b64 = code.slice(TRANSFER_CODE_PREFIX.length);
    const json = fromBase64Url(b64);
    const payload = JSON.parse(json) as TransferPayload;
    return (
      payload.version === 1 &&
      typeof payload.encrypted === 'string' &&
      typeof payload.iv === 'string' &&
      typeof payload.salt === 'string'
    );
  } catch {
    return false;
  }
}
