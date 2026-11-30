import { createContext, useContext } from 'react';
import type { Project } from './projectsApi';

/** Projeto aberto na área de trabalho. */
export type CurrentProject = {
  id: number;
  nome: string;
};

export type ProjectContextValue = {
  /** Projeto aberto, ou `null` enquanto o código ainda não foi guardado. */
  project: CurrentProject | null;
  /** O código mudou desde a última vez que foi guardado. */
  hasUnsavedChanges: boolean;
  /**
   * Guarda o código e os blocos com o nome informado: cria o projeto na
   * primeira vez (`POST`) e atualiza o mesmo projeto depois (`PUT`). Quando
   * tentar de novo não resolve, falha com um `SaveProjectError`.
   */
  saveProject: (nome: string) => Promise<void>;
  /** Abre um projeto guardado: o código vai para o editor e os blocos se refazem. */
  openProject: (project: Project) => void;
  /** Desliga o projeto apagado: o próximo salvamento cria um projeto novo. */
  forgetProject: (id: number) => void;
};

/** Falha ao guardar com uma mensagem própria para o usuário. */
export class SaveProjectError extends Error {}

export const ProjectContext = createContext<ProjectContextValue | undefined>(undefined);

export function useProject() {
  const context = useContext(ProjectContext);

  if (!context) {
    throw new Error('useProject deve ser usado dentro de um ProjectProvider');
  }

  return context;
}
