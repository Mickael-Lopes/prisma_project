import { useEffect, useState } from 'react';
import {
  Routes,
  Route,
  NavLink,
  Link,
  useParams,
  useLocation,
} from 'react-router-dom';
import {
  ArrowUpRight,
  ArrowRight,
  BookOpen,
  Layers,
  GraduationCap,
  Settings,
  Search,
  Clock,
  Play,
  Check,
  Menu,
  Sparkles,
  CreditCard,
  LayoutDashboard,
  Code2,
  Palette,
  BarChart3,
  Leaf,
} from 'lucide-react';
import type { Database, RecordData } from './model/types';
import { loadDatabase, insert, request } from './services/api';
import AdminManagement from './pages/AdminManagement';
import Modal from './components/Modal';
import Login from './pages/Login';
import { backendRequest, hasSession, logout } from './services/backend';
const money = (value: unknown) =>
  Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const date = (value: unknown) =>
  new Date(String(value)).toLocaleDateString('pt-BR');
function Art({ kind = 'design' }: { kind?: string }) {
  return (
    <div className={`course-art art-${kind}`} aria-hidden="true">
      {kind === 'react' ? (
        <>
          <span className="orbit one" />
          <span className="orbit two" />
          <span className="orbit three" />
          <i className="nucleus" />
        </>
      ) : kind === 'data' ? (
        <div className="bars">
          {[40, 75, 55, 105, 130, 95].map((h, i) => (
            <i key={i} style={{ height: h }} />
          ))}
        </div>
      ) : kind === 'web' ? (
        <div className="code-window">
          <i />
          <i />
          <i />
          <p>&lt; hello, world /&gt;</p>
          <span>build something great.</span>
        </div>
      ) : kind === 'brand' ? (
        <span className="big-type">
          Aa<span>THE ART OF TYPE</span>
        </span>
      ) : kind === 'business' ? (
        <>
          <span className="step s1" />
          <span className="step s2" />
          <span className="step s3" />
          <ArrowUpRight size={95} />
        </>
      ) : (
        <>
          <span className="shape circle" />
          <span className="shape square" />
          <span className="shape arch" />
          <span className="art-caption">make it meaningful.</span>
        </>
      )}
    </div>
  );
}
export default function App() {
  const [db, setDb] = useState<Database | null>(null),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [session, setSession] = useState<{
      userId: number;
      name: string | null;
      email: string;
      profile: string;
    } | null>(null),
    [checking, setChecking] = useState(hasSession()),
    [menu, setMenu] = useState(false),
    [search, setSearch] = useState('');
  const location = useLocation();
  async function refresh() {
    const current = await backendRequest('auth/me');
    const database = await loadDatabase();
    setSession(current);
    setDb(database);
    setError('');
  }
  useEffect(() => {
    const end = () => {
      setSession(null);
      setDb(null);
      setChecking(false);
      setError('');
    };
    window.addEventListener('lumina-session-ended', end);
    if (hasSession())
      refresh()
        .catch((e) => setError(e.message))
        .finally(() => setChecking(false));
    return () => window.removeEventListener('lumina-session-ended', end);
  }, []);
  useEffect(() => {
    setMenu(false);
    setSearch('');
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => setNotice(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [notice]);
  async function act(work: () => Promise<unknown>, message: string) {
    try {
      await work();
      await refresh();
      setNotice(message);
    } catch (e) {
      setNotice((e as Error).message);
    }
  }
  const nav = [
    ['/', 'Visão geral', LayoutDashboard],
    ['/cursos', 'Explorar cursos', BookOpen],
    ['/meus-cursos', 'Meu aprendizado', GraduationCap],
    ['/trilhas', 'Trilhas de conhecimento', Layers],
    ['/certificados', 'Certificados', Sparkles],
    ['/planos', 'Planos e assinatura', CreditCard],
    ['/gestao', 'Gestão da plataforma', Settings],
  ] as const;
  if (!checking && !session && !error) return <Login onLogin={refresh} />;
  if (!db)
    return (
      <main className="loading">
        <Leaf size={42} />
        <h1>Lumina</h1>
        <p role="status">{error || 'Preparando seu próximo passo…'}</p>
        {error && (
          <button
            className="btn btn-primary"
            onClick={() => {
              if (!hasSession()) {
                setError('');
                setChecking(false);
              } else window.location.reload();
            }}
          >
            Tentar novamente
          </button>
        )}
      </main>
    );
  const user = db.users.find((u) => u.id === session?.userId);
  const uid = session?.userId ?? 0;
  const lessonsFor = (id: number) =>
    db.lessons.filter((l) =>
      db.modules.some((m) => m.courseId === id && m.id === l.moduleId),
    );
  const progress = (id: number) => {
    const lessons = lessonsFor(id);
    return lessons.length
      ? Math.round(
          (100 *
            lessons.filter((l) =>
              db.lessonProgress.some(
                (p) =>
                  p.userId === uid &&
                  p.lessonId === l.id &&
                  p.status === 'COMPLETED',
              ),
            ).length) /
            lessons.length,
        )
      : 0;
  };
  function Cards({ courses }: { courses: RecordData[] }) {
    return (
      <div className="row g-4">
        {courses.map((course) => (
          <div key={course.id} className="col-md-6 col-xl-4">
            <Link className="card course-card" to={`/cursos/${course.id}`}>
              <Art kind={String(course.art || 'design')} />
              <div className="card-body">
                <div className="d-flex justify-content-between mb-3">
                  <span className="category-label">
                    {
                      db!.categories.find((c) => c.id === course.categoryId)
                        ?.name
                    }
                  </span>
                  <span className="level">{course.level}</span>
                </div>
                <h3>{course.title}</h3>
                <p>{course.description}</p>
                <div className="course-meta">
                  <span>
                    <Clock size={14} />
                    {course.totalHours}h de conteúdo
                  </span>
                  <span>
                    <BookOpen size={14} />
                    {lessonsFor(course.id).length} aulas
                  </span>
                </div>
                <div className="card-footer-line">
                  <span>
                    <span className="tiny-avatar">RA</span>
                    {db!.users.find((u) => u.id === course.instructorId)?.name}
                  </span>
                  <ArrowUpRight size={18} />
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>
    );
  }
  function Catalog({
    home = false,
    mine = false,
  }: {
    home?: boolean;
    mine?: boolean;
  }) {
    const [category, setCategory] = useState(0);
    const list = db!.courses.filter(
      (c) =>
        (!category || c.categoryId === category) &&
        (!mine ||
          db!.enrollments.some(
            (e) => e.userId === uid && e.courseId === c.id,
          )) &&
        `${c.title} ${c.description}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    );
    return (
      <>
        {home ? (
          <>
            <div className="welcome">
              <div>
                <span className="eyebrow">UM BOM DIA PARA APRENDER</span>
                <h1>
                  Olá, {String(user?.name || 'visitante').split(' ')[0]}{' '}
                  <span className="wave">✳</span>
                </h1>
                <p>Seu próximo capítulo começa com uma nova descoberta.</p>
              </div>
              <span className="date-label">
                {new Intl.DateTimeFormat('pt-BR', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                }).format(new Date())}
              </span>
            </div>
            <section className="hero">
              <div className="hero-copy">
                <span className="hero-tag">
                  <span /> CONHECIMENTO QUE TRANSFORMA
                </span>
                <h2>
                  Pequenos passos.
                  <br />
                  Grandes possibilidades.
                </h2>
                <p>
                  Aprenda no seu ritmo, descubra novos caminhos
                  <br className="d-none d-md-block" /> e construa o futuro que
                  você imagina.
                </p>
                <Link className="btn btn-light" to="/trilhas">
                  Encontre sua trilha <ArrowUpRight size={18} />
                </Link>
              </div>
              <div className="hero-art" aria-hidden="true">
                <div className="hero-ring" />
                <div className="hero-tile">
                  <Sparkles size={48} />
                </div>
                <div className="hero-leaf" />
                <div className="hero-sticker">
                  O próximo passo
                  <br />
                  <b>é seu.</b>
                  <ArrowUpRight size={30} />
                </div>
              </div>
            </section>
            <div className="stats-row">
              {[
                [
                  BookOpen,
                  db!.enrollments.filter((e) => e.userId === uid).length,
                  'Cursos em andamento',
                ],
                [
                  Check,
                  db!.lessonProgress.filter(
                    (p) => p.userId === uid && p.status === 'COMPLETED',
                  ).length,
                  'Aulas concluídas',
                ],
                [
                  GraduationCap,
                  db!.certificates.filter((c) => c.userId === uid).length,
                  'Certificados conquistados',
                ],
              ].map(([Icon, value, label], i) => {
                const I = Icon as typeof BookOpen;
                return (
                  <div className="stat" key={i}>
                    <span className={`stat-icon stat-${i}`}>
                      <I size={21} />
                    </span>
                    <div>
                      <strong>{String(value)}</strong>
                      <span>{String(label)}</span>
                    </div>
                    <ArrowUpRight size={17} />
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="page-heading">
            <div>
              <span className="eyebrow">SEU CONHECIMENTO, SEM LIMITES</span>
              <h1>
                {mine ? 'Meu aprendizado' : 'Explore novas possibilidades.'}
              </h1>
              <p>
                {mine
                  ? 'Continue de onde parou. Cada aula é um passo à frente.'
                  : 'Escolha um assunto e dê o próximo passo na sua jornada.'}
              </p>
            </div>
          </div>
        )}
        <div className="section-title">
          <div>
            <h2>
              {home
                ? 'Descubra seu próximo curso'
                : mine
                  ? 'Seus cursos'
                  : 'Catálogo de cursos'}
            </h2>
            {home && (
              <p>Novas habilidades para colocar suas ideias em movimento.</p>
            )}
          </div>
          {home && (
            <Link to="/cursos">
              Ver todos os cursos <ArrowRight size={16} />
            </Link>
          )}
        </div>
        <div className="filter-tabs">
          {[{ id: 0, name: 'Todos os cursos' }, ...db!.categories].map((c) => (
            <button
              key={c.id}
              className={category === c.id ? 'active' : ''}
              onClick={() => setCategory(c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>
        {mine &&
          list.map((c) => (
            <div className="surface learning-row" key={c.id}>
              <div>
                <h3>{c.title}</h3>
                <span>{progress(c.id)}% concluído</span>
                <div className="progress mt-2">
                  <div
                    className="progress-bar"
                    style={{ width: `${progress(c.id)}%` }}
                  />
                </div>
              </div>
              <Link className="btn btn-primary" to={`/cursos/${c.id}`}>
                Continuar <Play size={15} />
              </Link>
            </div>
          ))}
        {!mine && <Cards courses={home ? list.slice(0, 6) : list} />}{' '}
        {!list.length && (
          <div className="empty-state">
            <BookOpen />
            <h3>Nenhum curso por aqui ainda.</h3>
            <p>Explore outras categorias ou faça sua primeira matrícula.</p>
            <Link to="/cursos">Explorar catálogo</Link>
          </div>
        )}
      </>
    );
  }
  function Detail() {
    const { id } = useParams();
    const course = db!.courses.find((c) => c.id === Number(id));
    const [rating, setRating] = useState('5'),
      [comment, setComment] = useState(''),
      [busy, setBusy] = useState(false);
    if (!course)
      return (
        <p>
          Curso não encontrado. <Link to="/cursos">Voltar ao catálogo</Link>
        </p>
      );
    const enrolled = db!.enrollments.some(
      (e) => e.courseId === course.id && e.userId === uid,
    );
    const complete = progress(course.id) === 100;
    async function execute(work: () => Promise<unknown>, message: string) {
      setBusy(true);
      await act(work, message);
      setBusy(false);
    }
    return (
      <>
        <Link className="back-link" to="/cursos">
          ← Voltar para cursos
        </Link>
        <div className="detail-hero">
          <div>
            <span className="eyebrow">
              {course.level} · {course.totalHours} HORAS
            </span>
            <h1>{course.title}</h1>
            <p>{course.description}</p>
            <button
              className="btn btn-primary"
              disabled={busy || enrolled || !uid}
              onClick={() =>
                execute(
                  () =>
                    request(`learning/courses/${course.id}/enroll`, 'POST'),
                  'Matrícula realizada. Bons estudos!',
                )
              }
            >
              {enrolled ? 'Você está matriculado' : 'Quero aprender'}{' '}
              <Check size={17} />
            </button>
          </div>
          <Art kind={String(course.art || 'design')} />
        </div>
        <div className="section-title">
          <h2>Seu caminho de aprendizado</h2>
          <strong>{progress(course.id)}% concluído</strong>
        </div>
        <div className="progress mb-4">
          <div
            className="progress-bar"
            style={{ width: `${progress(course.id)}%` }}
          />
        </div>
        {db!.modules
          .filter((m) => m.courseId === course.id)
          .sort((a, b) => Number(a.order) - Number(b.order))
          .map((m) => (
            <section className="surface p-4 mb-3" key={m.id}>
              <h3>
                {m.order}. {m.title}
              </h3>
              {db!.lessons
                .filter((l) => l.moduleId === m.id)
                .sort((a, b) => Number(a.order) - Number(b.order))
                .map((l) => {
                  const done = db!.lessonProgress.some(
                    (p) =>
                      p.userId === uid &&
                      p.lessonId === l.id &&
                      p.status === 'COMPLETED',
                  );
                  return (
                    <div className="lesson-row" key={l.id}>
                      <div>
                        <span className="lesson-number">{l.order}</span>
                        <div>
                          <strong>{l.title}</strong>
                          <small>
                            {l.contentType} · {l.durationMinutes} min
                          </small>
                        </div>
                      </div>
                      <div>
                        <a
                          href={
                            /^https?:\/\//.test(String(l.contentUrl))
                              ? String(l.contentUrl)
                              : undefined
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-sm btn-outline-secondary"
                        >
                          Abrir conteúdo <ArrowUpRight size={14} />
                        </a>
                        <button
                          className={`btn btn-sm ${done ? 'btn-success' : 'btn-outline-primary'}`}
                          disabled={!enrolled || done || busy}
                          onClick={() =>
                            execute(async () => {
                              await request(`learning/lessons/${l.id}/complete`, 'POST');
                            }, 'Progresso atualizado!')
                          }
                        >
                          {done ? '✓ Concluída' : 'Concluir aula'}
                        </button>
                      </div>
                    </div>
                  );
                })}
            </section>
          ))}
        {!lessonsFor(course.id).length && (
          <p>O conteúdo deste curso está sendo preparado.</p>
        )}
        {complete && (
          <button
            disabled={busy}
            className="btn btn-primary mb-4"
            onClick={() =>
              execute(async () => {
                await request(`learning/courses/${course.id}/certificate`, 'POST');
              }, 'Certificado disponível na página Certificados.')
            }
          >
            Emitir meu certificado <GraduationCap size={18} />
          </button>
        )}
        <section className="surface p-4">
          <h2>Avaliações do curso</h2>
          {db!.reviews
            .filter((r) => r.courseId === course.id)
            .map((r) => (
              <p key={r.id}>
                <strong>
                  {db!.users.find((u) => u.id === r.userId)?.name} · {r.rating}
                  /5
                </strong>
                <br />
                {r.comment}
              </p>
            ))}
          {enrolled &&
            !db!.reviews.some(
              (r) => r.courseId === course.id && r.userId === uid,
            ) && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void execute(
                    () =>
                      insert('reviews', {
                        userId: uid,
                        courseId: course.id,
                        rating: Number(rating),
                        comment,
                        reviewedAt: new Date().toISOString(),
                      }),
                    'Avaliação enviada!',
                  );
                }}
              >
                <label className="form-label">
                  Sua nota
                  <select
                    className="form-select"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <textarea
                  aria-label="Seu comentário"
                  className="form-control mb-3"
                  placeholder="Como foi sua experiência?"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                <button disabled={busy} className="btn btn-primary">
                  Enviar avaliação
                </button>
              </form>
            )}
        </section>
      </>
    );
  }
  function Tracks() {
    return (
      <>
        <div className="page-heading">
          <div>
            <span className="eyebrow">UMA DIREÇÃO PARA CADA OBJETIVO</span>
            <h1>Trilhas de conhecimento</h1>
            <p>Cursos conectados para você ir mais longe.</p>
          </div>
        </div>
        {db!.tracks.map((t) => (
          <section className="surface p-4 mb-4" key={t.id}>
            <span className="category-label">
              {db!.categories.find((c) => c.id === t.categoryId)?.name}
            </span>
            <h2 className="mt-3">{t.title}</h2>
            <p>{t.description}</p>
            {db!.trackCourses
              .filter((r) => r.trackId === t.id)
              .sort((a, b) => Number(a.order) - Number(b.order))
              .map((r) => (
                <Link
                  className="track-step"
                  key={r.id}
                  to={`/cursos/${r.courseId}`}
                >
                  <span>{r.order}</span>
                  <strong>
                    {db!.courses.find((c) => c.id === r.courseId)?.title}
                  </strong>
                  <ArrowRight size={18} />
                </Link>
              ))}
          </section>
        ))}
      </>
    );
  }
  function Certificates() {
    return (
      <>
        <div className="page-heading">
          <div>
            <span className="eyebrow">CADA CONQUISTA CONTA</span>
            <h1>Seus certificados</h1>
            <p>O reconhecimento de tudo o que você aprendeu.</p>
          </div>
        </div>
        {!db!.certificates.some((c) => c.userId === uid) && (
          <div className="empty-state">
            <GraduationCap size={40} />
            <h2>Sua próxima conquista está a caminho.</h2>
            <p>
              Conclua todas as aulas de um curso para emitir seu certificado.
            </p>
            <Link className="btn btn-primary" to="/meus-cursos">
              Continuar aprendendo
            </Link>
          </div>
        )}
        {db!.certificates
          .filter((c) => c.userId === uid)
          .map((c) => (
            <article className="certificate" key={c.id}>
              <Leaf size={35} />
              <span className="eyebrow">LUMINA · CERTIFICADO DE CONCLUSÃO</span>
              <p>Certificamos que</p>
              <h2>{user?.name}</h2>
              <p>concluiu o curso</p>
              <h3>
                {db!.courses.find((item) => item.id === c.courseId)?.title}
              </h3>
              <p>
                Emitido em {date(c.issuedAt)} ·{' '}
                {db!.courses.find((item) => item.id === c.courseId)?.totalHours}{' '}
                horas
              </p>
              <small>Código de verificação: {c.verificationCode}</small>
              <button
                className="btn btn-outline-primary mt-4 d-print-none"
                onClick={() => window.print()}
              >
                Imprimir / salvar PDF
              </button>
            </article>
          ))}
      </>
    );
  }
  function Plans() {
    const [selected, setSelected] = useState<RecordData | null>(null),
      [method, setMethod] = useState('PIX'),
      [busy, setBusy] = useState(false);
    return (
      <>
        <div className="page-heading">
          <div>
            <span className="eyebrow">INVISTA NO SEU PRÓXIMO CAPÍTULO</span>
            <h1>Mais possibilidades para você.</h1>
            <p>
              Escolha um plano e simule sua assinatura. Nenhuma cobrança real
              será feita.
            </p>
          </div>
        </div>
        <div className="row g-4">
          {db!.plans.map((p, i) => (
            <div className="col-md-4" key={p.id}>
              <section className={`surface plan ${i === 1 ? 'featured' : ''}`}>
                <span className="eyebrow">
                  {i === 1 ? 'NOSSA RECOMENDAÇÃO' : 'APRENDA NO SEU RITMO'}
                </span>
                <h2>{p.name}</h2>
                <p>{p.description}</p>
                <h3>{money(p.price)}</h3>
                <small>
                  por {p.durationMonths}{' '}
                  {p.durationMonths === 1 ? 'mês' : 'meses'}
                </small>
                <hr />
                <p>✓ Acesso ao catálogo de cursos</p>
                <p>✓ Trilhas de conhecimento</p>
                <p>✓ Certificados de conclusão</p>
                <button
                  disabled={!uid}
                  className="btn btn-primary w-100"
                  onClick={() => setSelected(p)}
                >
                  Escolher plano <ArrowRight size={16} />
                </button>
              </section>
            </div>
          ))}
        </div>
        <section className="surface p-4 mt-4">
          <h2>Histórico de assinaturas e pagamentos</h2>
          <div className="table-responsive">
            <table className="table mt-3">
              <thead>
                <tr>
                  <th>Plano</th>
                  <th>Vigência</th>
                  <th>Valor</th>
                  <th>Método</th>
                  <th>Transação simulada</th>
                </tr>
              </thead>
              <tbody>
                {db!.subscriptions
                  .filter((s) => s.userId === uid)
                  .map((s) => {
                    const p = db!.payments.find(
                      (p) => p.subscriptionId === s.id,
                    );
                    return (
                      <tr key={s.id}>
                        <td>
                          {db!.plans.find((p) => p.id === s.planId)?.name}
                        </td>
                        <td>
                          {date(s.startsAt)} – {date(s.endsAt)}
                        </td>
                        <td>{p ? money(p.amount) : 'Pendente'}</td>
                        <td>{p?.method || '—'}</td>
                        <td>
                          <small>{p?.gatewayTransactionId || '—'}</small>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
          {!db!.subscriptions.some((s) => s.userId === uid) && (
            <p className="text-muted">Você ainda não possui uma assinatura.</p>
          )}
        </section>
        {selected && (
          <Modal
            title="Confirmar assinatura"
            close={() => {
              if (!busy) setSelected(null);
            }}
          >
            <span className="badge text-bg-warning mb-3">
              AMBIENTE DE SIMULAÇÃO
            </span>
            <h3>
              {selected.name} · {money(selected.price)}
            </h3>
            <p>
              Assinatura para {user?.name}, válida por {selected.durationMonths}{' '}
              meses.
            </p>
            <label className="form-label d-block">
              Método de pagamento
              <select
                className="form-select mt-2"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
              >
                <option>PIX</option>
                <option>Cartão de crédito</option>
                <option>Boleto</option>
              </select>
            </label>
            <p className="small text-muted">
              Não informe dados bancários. A transação é fictícia.
            </p>
            <button
              disabled={busy}
              className="btn btn-primary w-100"
              onClick={async () => {
                setBusy(true);
                await act(async () => {
                  const start = new Date(),
                    end = new Date(start);
                  end.setMonth(
                    end.getMonth() + Number(selected.durationMonths),
                  );
                  const s = await insert('subscriptions', {
                    userId: uid,
                    planId: selected.id,
                    startsAt: start.toISOString(),
                    endsAt: end.toISOString(),
                  });
                  try {
                    await insert('payments', {
                      subscriptionId: s.id,
                      amount: selected.price,
                      paidAt: start.toISOString(),
                      method,
                      gatewayTransactionId: `SIM-${crypto.randomUUID()}`,
                      endsAt: end.toISOString(),
                    });
                  } catch (e) {
                    await request(`subscriptions/${s.id}`, 'DELETE');
                    throw e;
                  }
                  setSelected(null);
                }, 'Pagamento simulado concluído!');
                setBusy(false);
              }}
            >
              {busy ? 'Processando…' : 'Simular pagamento'}
            </button>
          </Modal>
        )}
      </>
    );
  }
  return (
    <div className="app-shell">
      <aside className={`sidebar ${menu ? 'is-open' : ''}`}>
        <Link className="brand" to="/">
          <span>
            <Leaf size={25} />
          </span>
          lumina<span className="brand-dot">.</span>
        </Link>
        <div className="workspace-label">SEU ESPAÇO DE APRENDIZADO</div>
        <nav aria-label="Navegação principal">
          {nav.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/'}>
              <Icon size={19} />
              {label}
              {to === '/gestao' && session?.profile !== 'ADMIN' && (
                <span title="Acesso restrito" aria-label="Acesso restrito">
                  {' '}
                  🔒
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="upgrade">
            <Sparkles size={21} />
            <h3>Seu futuro merece mais.</h3>
            <p>Abra espaço para novas possibilidades.</p>
            <Link to="/planos">
              Conheça os planos <ArrowUpRight size={15} />
            </Link>
          </div>
          <span className="sidebar-caption">
            Feito para quem nunca para de aprender.
          </span>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <button
            className="icon-btn mobile-menu"
            aria-label="Abrir navegação"
            onClick={() => setMenu(!menu)}
          >
            <Menu />
          </button>
          <span className="breadcrumb-label">
            Sua jornada <span>/</span>{' '}
            {nav.find(([path]) => path === location.pathname)?.[1] ||
              'Detalhes do curso'}
          </span>
          <div className="header-actions">
            <label className="search-box">
              <Search size={17} />
              <input
                aria-label="Buscar cursos"
                placeholder="Buscar um novo conhecimento"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onFocus={() => {}}
              />
            </label>
            <div className="profile">
              <span className="avatar">
                {String(user?.name || 'V')
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')}
              </span>
              <span>{session?.name || session?.email}</span>
              <button
                className="btn btn-sm btn-outline-secondary"
                onClick={() => logout()}
              >
                Sair
              </button>
            </div>
          </div>
        </header>
        <main className="main-content">
          {notice && (
            <div className="notice" role="status">
              {notice}
              <button aria-label="Fechar aviso" onClick={() => setNotice('')}>
                ×
              </button>
            </div>
          )}
          {search &&
          !['/', '/cursos', '/meus-cursos'].includes(location.pathname) ? (
            <Catalog />
          ) : (
            <Routes>
              <Route path="/" element={<Catalog home />} />
              <Route path="/cursos" element={<Catalog />} />
              <Route path="/meus-cursos" element={<Catalog mine />} />
              <Route path="/cursos/:id" element={<Detail />} />
              <Route path="/trilhas" element={<Tracks />} />
              <Route path="/certificados" element={<Certificates />} />
              <Route path="/planos" element={<Plans />} />
              <Route
                path="/gestao"
                element={
                  <AdminManagement
                    db={db}
                    refresh={refresh}
                    profile={session?.profile || 'USER'}
                  />
                }
              />
              <Route
                path="*"
                element={
                  <div className="empty-state">
                    <h1>Página não encontrada</h1>
                    <Link to="/">Voltar ao início</Link>
                  </div>
                }
              />
            </Routes>
          )}
          <footer>
            lumina. <span>Aprender transforma. E tudo começa com você.</span>
            <span>Plataforma de cursos</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
