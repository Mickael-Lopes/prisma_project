import type { RecordData } from '../model/types';

let token = sessionStorage.getItem('lumina-api-token') || '';
export const hasSession = () => Boolean(token);
export function logout() {
  token = '';
  sessionStorage.removeItem('lumina-api-token');
  window.dispatchEvent(new Event('lumina-session-ended'));
}
export async function backendRequest(
  path: string,
  method = 'GET',
  body?: unknown,
) {
  let response: Response;
  try {
    response = await fetch(`/backend/${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error(
      'Não foi possível conectar à API. Inicie o backend NestJS na porta 3000.',
    );
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && path !== 'auth/login') {
      logout();
      throw new Error('Sua sessão expirou. Faça login novamente.');
    }
    const message = data?.message;
    throw new Error(
      Array.isArray(message)
        ? message.join(' ')
        : message ||
            'Não foi possível concluir a operação na API. Verifique o backend na porta 3000.',
    );
  }
  return data;
}
export async function login(email: string, password: string) {
  const data = await backendRequest('auth/login', 'POST', { email, password });
  if (!data?.access_token)
    throw new Error('A API não retornou o token de acesso.');
  token = data.access_token;
  sessionStorage.setItem('lumina-api-token', token);
}
export async function listUsers(): Promise<RecordData[]> {
  const users: RecordData[] = [];
  for (let skip = 0; ; skip += 100) {
    const page: RecordData[] = await backendRequest(
      `users?skip=${skip}&take=100`,
    );
    users.push(...page);
    if (page.length < 100) return users;
  }
}
