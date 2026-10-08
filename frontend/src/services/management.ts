import { backendRequest } from './backend';
import { entities } from '../model/entities';
import type { Database, RecordData } from '../model/types';

const routes: Record<string, string> = { categories: 'category', trackCourses: 'track-courses' };
export async function loadManagement(): Promise<Database> {
  const entries = await Promise.all(Object.keys(entities).map(async entity => {
    const rows: RecordData[] = [];
    for (let skip = 0; ; skip += 100) {
      const page: RecordData[] = await backendRequest(`${routes[entity] || entity}?skip=${skip}&take=100`);
      rows.push(...page);
      if (page.length < 100) break;
    }
    if (entity === 'trackCourses') rows.forEach((row, index) => { row.id = index + 1; });
    return [entity, rows] as const;
  }));
  return Object.fromEntries(entries);
}
export async function managementRequest(entity: string, method: string, values?: unknown, row?: RecordData) {
  const key = row ? entity === 'trackCourses' ? `/${row.trackId}/${row.courseId}` : `/${row.id}` : '';
  const body = values ? { ...(values as Record<string, unknown>) } : undefined;
  if (entity === 'trackCourses' && method === 'PATCH' && body) {
    delete body.trackId; delete body.courseId;
  }
  return backendRequest((routes[entity] || entity) + key, method, body);
}
