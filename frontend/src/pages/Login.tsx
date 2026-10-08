import { useState } from 'react';
import { login } from '../services/backend';
export default function Login({ onLogin }: { onLogin: () => Promise<void> }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      await login(String(f.get('email')).trim(), String(f.get('password')));
      await onLogin();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-page">
      <section className="surface login-card">
        <h1>Entre na Lumina</h1>
        <p>Acesse sua plataforma de cursos.</p>
        {error && (
          <div role="alert" className="alert alert-danger">
            {error}
          </div>
        )}
        <form onSubmit={submit}>
          <label className="form-label d-block mb-3">
            E-mail
            <input
              className="form-control"
              name="email"
              type="email"
              autoComplete="username"
              required
              disabled={busy}
            />
          </label>
          <label className="form-label d-block mb-3">
            Senha
            <input
              className="form-control"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              disabled={busy}
            />
          </label>
          <button className="btn btn-primary" disabled={busy}>
            {busy ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </section>
    </main>
  );
}
