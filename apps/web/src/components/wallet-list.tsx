'use client';

import { useState } from 'react';
import { useApp } from '@/lib/context';
import { WalletCard } from './wallet-card';
import { CreateWalletButton } from './create-wallet-button';
import { WalletDetail } from './wallet-detail';
import { ImportWallet } from './import-wallet';
import { Button } from '@/components/ui/button';
import type { StandaloneWallet } from '@standalone/core';

export function WalletList() {
  const { wallets, lock } = useApp();
  const [selected, setSelected] = useState<StandaloneWallet | null>(null);
  const [showImport, setShowImport] = useState(false);

  if (selected) {
    return <WalletDetail wallet={selected} onBack={() => setSelected(null)} />;
  }

  if (showImport) {
    return <ImportWallet onBack={() => setShowImport(false)} />;
  }

  return (
    <div className="min-h-screen bg-background p-4 max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Standalone</h1>
        <Button variant="ghost" size="sm" onClick={lock}>
          Lock
        </Button>
      </div>

      <div className="flex gap-2 mb-6">
        <CreateWalletButton />
        <Button variant="outline" onClick={() => setShowImport(true)}>
          Import Wallet
        </Button>
      </div>

      {wallets.length === 0 ? (
        <p className="text-muted-foreground text-center py-12">
          No wallets yet. Create one or import a transfer code.
        </p>
      ) : (
        <div className="space-y-3">
          {wallets.map((w) => (
            <WalletCard key={w.id} wallet={w} onSelect={setSelected} />
          ))}
        </div>
      )}
    </div>
  );
}
