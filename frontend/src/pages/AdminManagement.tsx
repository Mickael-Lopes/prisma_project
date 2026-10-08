import type { Database } from '../model/types';
import Management from './Management';
export default function AdminManagement({
  db,
  refresh,
  profile,
}: {
  db: Database;
  refresh: () => Promise<void>;
  profile: string;
}) {
  if (profile !== 'ADMIN')
    return (
      <section className="surface p-4" role="alert">
        <h1>Acesso restrito</h1>
        <p>
          A Gestão da plataforma está disponível apenas para administradores.
        </p>
      </section>
    );
  return <Management db={db} refresh={refresh} />;
}
