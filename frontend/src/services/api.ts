import type { Database, RecordData } from '../model/types';
import { backendRequest } from './backend';
import { entities } from '../model/entities';
const routes: Record<string, string> = {
  categories: 'category',
  trackCourses: 'track-courses',
  lessonProgress: 'lesson-progress',
};
export async function request(path: string, method = 'GET', body?: unknown) {
  const [entity, ...key] = path.split('/');
  const [name, query] = entity.split('?');
  return backendRequest(
    [(routes[name] || name) + (query ? '?' + query : ''), ...key].join('/'),
    method,
    body,
  );
}
export async function loadDatabase(): Promise<Database> {
  const session = await backendRequest('auth/me');
  const entries = await Promise.all(
    [...new Set([
      ...Object.keys(entities),
      'enrollments',
      'lessonProgress',
      'reviews',
      'certificates',
      'subscriptions',
      'payments',
    ])].map(
      async (entity) => {
        if (entity === 'users' && session.profile !== 'ADMIN')
          return [
            entity,
            [
              {
                id: session.userId,
                name: session.name,
                email: session.email,
                profile: session.profile,
              },
            ],
          ] as const;
        const rows: RecordData[] = [];
        for (let skip = 0; ; skip += 100) {
          const page: RecordData[] = await request(
            entity + '?skip=' + skip + '&take=100',
          );
          if (!Array.isArray(page)) {
            throw new Error(`A API retornou dados inválidos para ${entity}. Tente novamente.`);
          }
          rows.push(...page);
          if (page.length < 100) break;
        }
        if (entity === 'trackCourses')
          rows.forEach((row, index) => {
            row.id = index + 1;
          });
        return [entity, rows] as const;
      },
    ),
  );
  return Object.fromEntries(entries);
}
export async function insert(
  entity: string,
  data: Omit<RecordData, 'id'>,
): Promise<RecordData> {
  return request(entity, 'POST', data);
}
