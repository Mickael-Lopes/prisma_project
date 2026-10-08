import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import Modal from '../components/Modal';
import type { RecordData } from '../model/types';
import { backendRequest, hasSession, listUsers, login, logout } from '../services/backend';

export default function UsersManagement({ onChanged }: { onChanged?: () => Promise<void> }) {
  const [users, setUsers] = useState<RecordData[]>([]);
  const [authenticated, setAuthenticated] = useState(hasSession);
  const [editing, setEditing] = useState<RecordData | null | undefined>();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState('');

  async function refresh() {
    setUsers(await listUsers());
  }
  function report(e: unknown) {
    setError((e as Error).message);
    setAuthenticated(hasSession());
  }
  useEffect(() => {
    if (hasSession()) refresh().catch(report);
  }, []);

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError(''); setNotice('');
    try {
      await login(String(form.get('email')).trim(), String(form.get('password')));
      setAuthenticated(true);
      await refresh();
    } catch (e) { report(e); }
    finally { setBusy(false); }
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get('password') || '');
    const data = {
      name: String(form.get('name')).trim(),
      email: String(form.get('email')).trim(),
      profile: String(form.get('profile') || 'USER'),
      ...(password ? { password } : {}),
    };
    setBusy(true); setError(''); setNotice('');
    try {
      if ((!editing || password) && password.length < 6)
        throw new Error('A senha deve ter pelo menos 6 caracteres.');
      await backendRequest(`users${editing ? `/${editing.id}` : ''}`, editing ? 'PATCH' : 'POST', data);
      setEditing(undefined);
      setNotice('Usuário salvo no banco de dados da API.');
      if (hasSession()) await refresh();
      await onChanged?.();
    } catch (e) { report(e); }
    finally { setBusy(false); }
  }
  async function remove(user: RecordData) {
    if (!confirm(`Excluir ${user.name} do banco de dados?`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await backendRequest(`users/${user.id}`, 'DELETE');
      setNotice('Usuário excluído do banco de dados.');
      await refresh();
      await onChanged?.();
    } catch (e) { report(e); }
    finally { setBusy(false); }
  }
  return <>
    <div className="page-heading">
      <div><span className="eyebrow">GESTÃO DE USUÁRIOS</span>
        <h1>Usuários da plataforma</h1><p>Cadastros armazenados no banco de dados da API.</p></div>
      <button disabled={busy || !authenticated} className="btn btn-primary" onClick={() => { setError(''); setEditing(null); }}>
        <Plus size={17} /> Novo usuário
      </button>
    </div>
    {error && editing === undefined && <div role="alert" className="alert alert-danger">{error}</div>}
    {notice && <div role="status" className="alert alert-success">{notice}</div>}
    {!authenticated ? <section className="surface p-4">
      <h2>Entrar para gerenciar usuários</h2>
      <p>Use uma conta de administrador cadastrada na API.</p>
      <form onSubmit={signIn}>
        <label className="form-label d-block mb-3">E-mail
          <input name="email" type="email" autoComplete="username" required className="form-control" /></label>
        <label className="form-label d-block mb-3">Senha
          <input name="password" type="password" autoComplete="current-password" required className="form-control" /></label>
        <button disabled={busy} className="btn btn-primary">{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </section> : <section className="surface p-4">
      <div className="d-flex justify-content-between gap-3 mb-4 flex-wrap">
        <h2>Usuários <span className="count">{users.length}</span></h2>
        <input aria-label="Buscar usuários" placeholder="Buscar registros…" className="form-control w-auto"
          value={filter} onChange={e => setFilter(e.target.value)} />
        <button disabled={busy} className="btn btn-outline-primary" onClick={() => { setError(''); refresh().catch(report); }}>Atualizar</button>
        <button disabled={busy} className="btn btn-outline-primary" onClick={() => { logout(); setAuthenticated(false); setUsers([]); }}>Sair</button>
      </div>
      <div className="table-responsive"><table className="table align-middle">
        <thead><tr><th>Nome completo</th><th>E-mail</th><th>Ações</th></tr></thead>
        <tbody>{users.filter(u => `${u.name} ${u.email}`.toLowerCase().includes(filter.toLowerCase())).map(u =>
          <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>
            <button disabled={busy} className="icon-btn" aria-label={`Editar ${u.name}`} onClick={() => { setError(''); setEditing(u); }}><Pencil size={16} /></button>
            <button disabled={busy} className="icon-btn" aria-label={`Excluir ${u.name}`} onClick={() => void remove(u)}><Trash2 size={16} /></button>
          </td></tr>)}</tbody>
      </table></div>
      {!users.length && <p>Nenhum usuário cadastrado no banco da API.</p>}
    </section>}
    {editing !== undefined && <Modal title={editing ? 'Editar usuário' : 'Cadastrar usuário'} close={() => { if (!busy) setEditing(undefined); }}>
      <form onSubmit={save}>
        <label className="form-label d-block mb-3">Perfil
          <select name="profile" className="form-select" defaultValue={String(editing?.profile || 'USER')}>
            <option value="USER">Usuário</option><option value="ADMIN">Administrador</option>
          </select></label>
        <label className="form-label d-block mb-3">Nome completo
          <input name="name" required className="form-control" defaultValue={String(editing?.name || '')} /></label>
        <label className="form-label d-block mb-3">E-mail
          <input name="email" type="email" required className="form-control" defaultValue={String(editing?.email || '')} /></label>
        <label className="form-label d-block mb-3">{editing ? 'Nova senha (deixe em branco para manter)' : 'Senha'}
          <input name="password" type="password" autoComplete="new-password" minLength={6} required={!editing} className="form-control" /></label>
        {error && <div role="alert" className="alert alert-danger">{error}</div>}
        <button disabled={busy} className="btn btn-primary w-100">{busy ? 'Salvando…' : 'Salvar cadastro'}</button>
      </form>
    </Modal>}
  </>;
}
