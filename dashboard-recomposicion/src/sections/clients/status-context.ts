'use client';

import type { Client, ClientStatus } from 'src/types/coach';

import { useContext, createContext } from 'react';

export const StatusContext = createContext<(client: Client, status: ClientStatus) => void>(() => {});

/** Cambia el estado de un cliente. Si aún no tiene medidas, las pide antes de activarlo. */
export const useChangeStatus = () => useContext(StatusContext);
