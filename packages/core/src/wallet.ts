import { Wallet } from 'ethers';

export interface CreateWalletResult {
  id: string;
  address: string;
  privateKey: string;
}

export function createWallet(): CreateWalletResult {
  const wallet = Wallet.createRandom();
  return {
    id: crypto.randomUUID(),
    address: wallet.address,
    privateKey: wallet.privateKey,
  };
}

export function getAddress(privateKey: string): string {
  const wallet = new Wallet(privateKey);
  return wallet.address;
}
