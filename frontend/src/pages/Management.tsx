import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { entities } from '../model/entities';
import type { Database, RecordData } from '../model/types';
import Modal from '../components/Modal';
import { managementRequest } from '../services/management';
import UsersManagement from './UsersManagement';
export default function Management({
  db,
  refresh,
}: {
  db: Database;
  refresh: () => Promise<void>;
}) {
  const [entity, setEntity] = useState('users'),
    [editing, setEditing] = useState<RecordData | null | undefined>(),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [filter, setFilter] = useState('');
  const schema = entities[entity];
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    const values: Record<string, string | number> = {};
    schema.fields.forEach((field) => {
      if (entity === 'trackCourses' && editing && ['trackId', 'courseId'].includes(field.key)) {
        values[field.key] = Number(editing[field.key]);
        return;
      }
      values[field.key] =
        field.relation || field.type === 'number'
          ? Number(form.get(field.key))
          : String(form.get(field.key) || '').trim();
    });
    try {
      if (
        schema.fields.some((f) => !f.optional && !String(values[f.key]).trim())
      )
        throw new Error('Preencha os campos obrigatórios.');
      if (
        schema.fields.some(
          (f) => f.type === 'number' && Number(values[f.key]) <= 0,
        )
      )
        throw new Error('Informe valores numéricos maiores que zero.');
      if (
        (db[entity] || []).some(
          (r) =>
            r.id !== editing?.id &&
            ((entity === 'users' &&
              String(r.email).toLowerCase() ===
                String(values.email).toLowerCase()) ||
              (entity === 'categories' &&
                String(r.name).toLowerCase() ===
                  String(values.name).toLowerCase()) ||
              (['modules', 'lessons', 'trackCourses'].includes(entity) &&
                r.order === values.order &&
                r[
                  entity === 'modules'
                    ? 'courseId'
                    : entity === 'lessons'
                      ? 'moduleId'
                      : 'trackId'
                ] ===
                  values[
                    entity === 'modules'
                      ? 'courseId'
                      : entity === 'lessons'
                        ? 'moduleId'
                        : 'trackId'
                  ]) ||
              (entity === 'trackCourses' &&
                r.trackId === values.trackId &&
                r.courseId === values.courseId)),
        )
      )
        throw new Error(
          'Já existe um registro com esse e-mail, nome, posição ou associação.',
        );
      await managementRequest(
        entity,
        editing ? 'PATCH' : 'POST',
        {
          ...values,
          ...(entity === 'users' && !editing
            ? { createdAt: new Date().toISOString() }
            : {}),
        },
        editing || undefined,
      );
      await refresh();
      setEditing(undefined);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function remove(row: RecordData) {
    const used = Object.entries(db).some(
      ([key, rows]) =>
        key !== entity &&
        rows.some(
          (r) =>
            Object.entries(r).some(
              ([field, value]) =>
                field ===
                  (
                    {
                      users: 'userId',
                      categories: 'categoryId',
                      courses: 'courseId',
                      modules: 'moduleId',
                      lessons: 'lessonId',
                      tracks: 'trackId',
                      plans: 'planId',
                    } as Record<string, string>
                  )[entity] && value === row.id,
            ) ||
            (entity === 'users' && r.instructorId === row.id),
        ),
    );
    if (used) {
      setError(
        'Este registro possui vínculos. Remova os vínculos antes de excluir.',
      );
      return;
    }
    if (!confirm('Excluir este registro?')) return;
    try {
      await managementRequest(entity, 'DELETE', undefined, row);
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  if (entity === 'users')
    return (
      <>
        <div className="filter-tabs flex-wrap">
          {Object.entries(entities).map(([key, value]) => (
            <button key={key} className={key === entity ? 'active' : ''}
              onClick={() => { setEntity(key); setError(''); setEditing(undefined); }}>
              {value.label}
            </button>
          ))}
        </div>
        <UsersManagement onChanged={refresh} />
      </>
    );
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ESPAÇO DE GESTÃO</span>
          <h1>Organize o conhecimento.</h1>
          <p>Conteúdo, pessoas e conexões em um só lugar.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setError('');
            setEditing(null);
          }}
        >
          <Plus size={17} /> Novo {schema.singular}
        </button>
      </div>
      <div className="filter-tabs flex-wrap">
        {Object.entries(entities).map(([key, value]) => (
          <button
            key={key}
            onClick={() => {
              setEntity(key);
              setFilter('');
              setError('');
            }}
            className={key === entity ? 'active' : ''}
          >
            {value.label}
          </button>
        ))}
      </div>
      {error && editing === undefined && (
        <div role="alert" className="alert alert-danger">
          {error}
        </div>
      )}
      <section className="surface p-4">
        <div className="d-flex justify-content-between gap-3 mb-4">
          <h2>
            {schema.label} <span className="count">{db[entity].length}</span>
          </h2>
          <input
            aria-label="Filtrar registros"
            className="form-control w-auto"
            placeholder="Buscar registros…"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
        <div className="table-responsive">
          <table className="table align-middle">
            <thead>
              <tr>
                {schema.fields
                  .filter((f) => f.type !== 'password')
                  .slice(0, 4)
                  .map((f) => (
                    <th key={f.key}>{f.label}</th>
                  ))}
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {db[entity]
                .filter((r) =>
                  JSON.stringify(r)
                    .toLowerCase()
                    .includes(filter.toLowerCase()),
                )
                .map((row) => (
                  <tr key={row.id}>
                    {schema.fields
                      .filter((f) => f.type !== 'password')
                      .slice(0, 4)
                      .map((f) => (
                        <td key={f.key}>
                          {f.relation
                            ? String(
                                db[f.relation].find((r) => r.id === row[f.key])
                                  ?.title ||
                                  db[f.relation].find(
                                    (r) => r.id === row[f.key],
                                  )?.name ||
                                  '—',
                              )
                            : String(row[f.key] ?? '—')}
                        </td>
                      ))}
                    <td className="text-nowrap">
                      <button
                        className="icon-btn"
                        aria-label="Editar registro"
                        onClick={() => {
                          setError('');
                          setEditing(row);
                        }}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        className="icon-btn"
                        aria-label="Excluir registro"
                        onClick={() => void remove(row)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {!db[entity].length && (
            <p className="text-muted">
              Nenhum registro. Comece pelo primeiro cadastro.
            </p>
          )}
        </div>
      </section>
      {editing !== undefined && (
        <Modal
          title={`${editing ? 'Editar' : 'Cadastrar'} ${schema.singular}`}
          close={() => setEditing(undefined)}
        >
          <form onSubmit={save}>
            {schema.fields.map((f) => (
              <label className="form-label d-block mb-3" key={f.key}>
                {f.label}
                {f.relation || f.options ? (
                  <select
                    className="form-select mt-1"
                    name={f.key}
                    disabled={entity === 'trackCourses' && Boolean(editing) && ['trackId', 'courseId'].includes(f.key)}
                    required
                    defaultValue={String(editing?.[f.key] ?? '')}
                  >
                    <option value="">Selecione…</option>
                    {f.relation
                      ? db[f.relation].map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.title || r.name}
                          </option>
                        ))
                      : f.options?.map((o) => <option key={o}>{o}</option>)}
                  </select>
                ) : f.type === 'textarea' ? (
                  <textarea
                    className="form-control mt-1"
                    name={f.key}
                    required={!f.optional}
                    defaultValue={String(editing?.[f.key] ?? '')}
                  />
                ) : (
                  <input
                    className="form-control mt-1"
                    name={f.key}
                    type={f.type}
                    min={f.type === 'number' ? 1 : undefined}
                    step={
                      ['price', 'totalHours'].includes(f.key) ? '0.01' : '1'
                    }
                    required={
                      !f.optional || (f.type === 'password' && !editing)
                    }
                    minLength={f.type === 'password' ? 8 : undefined}
                    defaultValue={
                      f.type === 'password'
                        ? ''
                        : String(editing?.[f.key] ?? '')
                    }
                  />
                )}
              </label>
            ))}
            {error && (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            )}
            <button disabled={busy} className="btn btn-primary w-100">
              {busy ? 'Salvando…' : 'Salvar cadastro'}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
