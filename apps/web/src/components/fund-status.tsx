'use client';

import { useState, useEffect } from 'react';
import { createRailgunProvider } from '@standalone/core';
import type { PendingOperation } from '@standalone/core';
import { useApp } from '@/lib/context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface FundStatusProps {
  operation: PendingOperation;
  walletAddress: string;
  onWithdrawn: () => void;
}

export function FundStatus({ operation, walletAddress, onWithdrawn }: FundStatusProps) {
  const { updatePendingOperation, removePendingOperation } = useApp();
  const [timeLeft, setTimeLeft] = useState('');
  const [canWithdraw, setCanWithdraw] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const update = () => {
      const now = Date.now();
      const remaining = operation.minWithdrawAt - now;

      if (remaining <= 0) {
        setCanWithdraw(true);
        setTimeLeft('Ready');
        return;
      }

      const minutes = Math.floor(remaining / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);
      setTimeLeft(`${minutes}m ${seconds}s`);
      setCanWithdraw(false);
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [operation.minWithdrawAt]);

  const handleWithdraw = async () => {
    setIsWithdrawing(true);
    setError('');

    try {
      const provider = createRailgunProvider();
      await provider.init(operation.chain);

      await updatePendingOperation(operation.id, { status: 'withdrawing' });

      await provider.withdraw({
        operationId: operation.id,
        railgunNote: operation.railgunNote,
        toAddress: walletAddress,
        chain: operation.chain,
      });

      await removePendingOperation(operation.id);
      onWithdrawn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Withdrawal failed');
      await updatePendingOperation(operation.id, { status: 'shielded' });
    } finally {
      setIsWithdrawing(false);
    }
  };

  const statusLabel: Record<string, string> = {
    depositing: 'Depositing...',
    shielded: 'In Privacy Pool',
    withdrawing: 'Withdrawing...',
    complete: 'Complete',
    failed: 'Failed',
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {operation.amount} {operation.token} — {operation.chain}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Status</span>
          <span>{statusLabel[operation.status] || operation.status}</span>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Time until withdrawal</span>
          <span className={canWithdraw ? 'text-green-400' : ''}>{timeLeft}</span>
        </div>

        {/* Progress bar */}
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-1000"
            style={{
              width: `${Math.min(100, ((Date.now() - operation.depositedAt) / (operation.minWithdrawAt - operation.depositedAt)) * 100)}%`,
            }}
          />
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        {canWithdraw && operation.status === 'shielded' && (
          <Button
            className="w-full"
            onClick={handleWithdraw}
            disabled={isWithdrawing}
          >
            {isWithdrawing ? 'Withdrawing...' : 'Withdraw to Ledger'}
          </Button>
        )}

        <p className="text-xs text-muted-foreground">
          Longer wait = higher anonymity. You can withdraw anytime after the minimum period.
        </p>
      </CardContent>
    </Card>
  );
}
