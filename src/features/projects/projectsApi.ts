import axios from 'axios';
import { api } from '../../services/api';
import type { WorkspaceState } from '../blocks/types';

/** Corpo de `POST /projects` e `PUT /projects/{id}` (openapi.yaml do backend). */
export type ProjectInput = {
  nome: string;
  codigoFonte: string;
  /** Estado dos blocos no formato de `Blockly.serialization`. */
  estadoBlocos: WorkspaceState;
};

export type Project = ProjectInput & {
  id: number;
  criadoEm: string;
  atualizadoEm: string;
};

/** Página de `GET /projects`: do mais recente para o mais antigo. */
export type ProjectPage = {
  items: Project[];
  page: number;
  limit: number;
  total: number;
};

/** Limites do backend (`PROJECT_LIMITS`), em caracteres. */
export const PROJECT_NAME_MAX_LENGTH = 100;
export const PROJECT_CODE_MAX_LENGTH = 10_000;
/** Do `estadoBlocos` serializado em JSON. */
export const PROJECT_BLOCKS_MAX_LENGTH = 50_000;

export function createProject(input: ProjectInput) {
  return api.post<Project>('/projects', input);
}

export function updateProject(id: number, input: ProjectInput) {
  return api.put<Project>(`/projects/${id}`, input);
}

export function listProjects(page: number, limit: number) {
  return api.get<ProjectPage>('/projects', { params: { page, limit } });
}

export function deleteProject(id: number) {
  return api.delete(`/projects/${id}`);
}

/** O projeto não existe mais: foi apagado em outra aba ou pela API. */
export function isProjectNotFound(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 404;
}
