import type {CartoonProject} from '../types/studio';

const PROJECTS_KEY = 'celbox.projects.v1';
const ACTIVE_ID_KEY = 'celbox.activeId.v1';

export function loadSavedProjects(): CartoonProject[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is CartoonProject =>
        p &&
        typeof p.id === 'string' &&
        typeof p.title === 'string' &&
        Array.isArray(p.frames) &&
        p.frames.length > 0
    );
  } catch {
    return [];
  }
}

export function saveProjects(projects: CartoonProject[]): boolean {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveProjectId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_ID_KEY);
  } catch {
    return null;
  }
}

export function saveActiveProjectId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_ID_KEY, id);
  } catch {
    // ignore storage quota errors
  }
}
