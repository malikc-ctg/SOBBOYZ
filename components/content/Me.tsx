'use client';

import { createContext, useContext } from 'react';

interface Me {
  id: string;
  firstName: string;
  /** Admins write and approve posts and manage permissions; sales staff look and upload. */
  isAdmin: boolean;
}

const MeContext = createContext<Me | null>(null);

export function MeProvider({ me, children }: { me: Me; children: React.ReactNode }) {
  return <MeContext.Provider value={me}>{children}</MeContext.Provider>;
}

export function useMe(): Me {
  const me = useContext(MeContext);
  if (!me) throw new Error('useMe needs a MeProvider above it');
  return me;
}
