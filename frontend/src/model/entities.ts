import type { Entity, Field } from './types';
const f = (
  key: string,
  label: string,
  type = 'text',
  relation?: string,
): Field => ({ key, label, type, relation });
export const entities: Record<string, Entity> = {
  users: {
    label: 'Usuários',
    singular: 'usuário',
    fields: [
      f('name', 'Nome completo'),
      f('email', 'E-mail', 'email'),
      { ...f('password', 'Senha de demonstração', 'password'), optional: true },
    ],
  },
  categories: {
    label: 'Categorias',
    singular: 'categoria',
    fields: [f('name', 'Nome'), f('description', 'Descrição', 'textarea')],
  },
  courses: {
    label: 'Cursos',
    singular: 'curso',
    fields: [
      f('title', 'Título'),
      f('description', 'Descrição', 'textarea'),
      f('instructorId', 'Instrutor', 'select', 'users'),
      f('categoryId', 'Categoria', 'select', 'categories'),
      {
        key: 'level',
        label: 'Nível',
        options: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
      },
      f('totalHours', 'Carga horária', 'number'),
    ],
  },
  modules: {
    label: 'Módulos',
    singular: 'módulo',
    fields: [
      f('title', 'Título'),
      f('courseId', 'Curso', 'select', 'courses'),
      f('order', 'Ordem', 'number'),
    ],
  },
  lessons: {
    label: 'Aulas',
    singular: 'aula',
    fields: [
      f('title', 'Título'),
      f('moduleId', 'Módulo', 'select', 'modules'),
      {
        key: 'contentType',
        label: 'Tipo de conteúdo',
        options: ['TEXT', 'VIDEO', 'QUIZ'],
      },
      f('contentUrl', 'URL do conteúdo', 'url'),
      f('durationMinutes', 'Duração em minutos', 'number'),
      f('order', 'Ordem', 'number'),
    ],
  },
  tracks: {
    label: 'Trilhas',
    singular: 'trilha',
    fields: [
      f('title', 'Título'),
      f('description', 'Descrição', 'textarea'),
      f('categoryId', 'Categoria', 'select', 'categories'),
    ],
  },
  trackCourses: {
    label: 'Cursos das trilhas',
    singular: 'curso na trilha',
    fields: [
      f('trackId', 'Trilha', 'select', 'tracks'),
      f('courseId', 'Curso', 'select', 'courses'),
      f('order', 'Ordem', 'number'),
    ],
  },
  plans: {
    label: 'Planos',
    singular: 'plano',
    fields: [
      f('name', 'Nome'),
      f('description', 'Descrição', 'textarea'),
      f('price', 'Preço (R$)', 'number'),
      f('durationMonths', 'Duração em meses', 'number'),
    ],
  },
};
