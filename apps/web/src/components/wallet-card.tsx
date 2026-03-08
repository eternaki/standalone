'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getAllBalances } from '@standalone/core';
import type { StandaloneWallet, ChainBalance } from '@standalone/core';

interface WalletCardProps {
  wallet: StandaloneWallet;
  onSelect: (wallet: StandaloneWallet) => void;
}

export function WalletCard({ wallet, onSelect }: WalletCardProps) {
  const [balances, setBalances] = useState<ChainBalance[]>([]);

  useEffect(() => {
    getAllBalances(wallet.address).then(setBalances);
  }, [wallet.address]);

  const shortAddress = `${wallet.address.slice(0, 6)}...${wallet.address.slice(-4)}`;

  return (
    <Card
      className="cursor-pointer hover:border-primary transition-colors"
      onClick={() => onSelect(wallet)}
    >
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-mono">{shortAddress}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-1">
          {balances.map((b) => (
            <div key={b.chain} className="flex justify-between text-sm">
              <span className="text-muted-foreground">{b.chain}</span>
              <span>{parseFloat(b.balance).toFixed(4)} {b.symbol}</span>
            </div>
          ))}
          {balances.length === 0 && (
            <p className="text-sm text-muted-foreground">Loading balances...</p>
          )}
        </div>
        {wallet.status === 'pending-transfer' && (
          <div className="mt-2 text-xs text-orange-500 font-medium">
            Pending transfer
          </div>
        )}
      </CardContent>
    </Card>
  );
}
