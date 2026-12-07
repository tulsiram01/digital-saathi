import { createContext, useContext } from 'react';
import type { AppRole } from '@/lib/database.types';

/** For showing the right UI only. The database enforces what each role may actually do. */
export type RolesState = { status: 'loading' | 'ready' | 'error'; roles: AppRole[]; reload: () => void };

export const RolesContext = createContext<RolesState>({ status: 'ready', roles: [], reload: () => {} });

export const useRoles = () => useContext(RolesContext);
