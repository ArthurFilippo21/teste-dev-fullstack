import { useSyncExternalStore } from 'react';
import type { Papel } from './api';

/** Quem está logado neste navegador. */
export type SessaoUsuario = { token: string; usuario: { id: string; nome: string; papel: Papel } };

const CHAVE = 'ceu-remoto:sessao';
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((ouvinte) => ouvinte());

let bruto: string | null = null;
let atual: SessaoUsuario | null = null;

export function lerSessao(): SessaoUsuario | null {
  const novo = localStorage.getItem(CHAVE);
  if (novo !== bruto) {
    bruto = novo;
    try {
      atual = novo ? (JSON.parse(novo) as SessaoUsuario) : null;
    } catch {
      atual = null;
    }
  }
  return atual;
}

export function iniciarSessao(sessao: SessaoUsuario) {
  localStorage.setItem(CHAVE, JSON.stringify(sessao));
  avisar();
}

export function encerrarSessao() {
  localStorage.removeItem(CHAVE);
  avisar();
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  window.addEventListener('storage', ouvinte); // login ou logout em outra aba
  return () => {
    ouvintes.delete(ouvinte);
    window.removeEventListener('storage', ouvinte);
  };
}

export const useSessaoUsuario = () => useSyncExternalStore(assinar, lerSessao);
