'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { createWallet } from '@standalone/core';
import { useApp } from '@/lib/context';

export function CreateWalletButton() {
  const { addWallet } = useApp();
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    setLoading(true);
    try {
      const { id, address, privateKey } = createWallet();
      await addWallet({
        id,
        address,
        privateKey,
        status: 'active',
        createdAt: Date.now(),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button onClick={handleCreate} disabled={loading}>
      {loading ? 'Creating...' : '+ Create Wallet'}
    </Button>
  );
}
