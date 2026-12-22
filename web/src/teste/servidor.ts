import { setupServer } from 'msw/node';

export const servidor = setupServer();
export const url = (caminho: string) => `http://api.teste${caminho}`;
