'use client';

import { useApp } from '@/lib/context';
import { UnlockScreen } from '@/components/unlock-screen';
import { WalletList } from '@/components/wallet-list';

export default function Home() {
  const { isUnlocked } = useApp();

  if (!isUnlocked) return <UnlockScreen />;

  return <WalletList />;
}
