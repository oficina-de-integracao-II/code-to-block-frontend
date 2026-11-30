import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useEditor } from '../editor/EditorContext';
import { useFunctions } from '../functions/FunctionsContext';
import { buildProjectInput } from './buildProjectInput';
import { ProjectContext, type CurrentProject } from './ProjectContext';
import { createProject, updateProject, type Project } from './projectsApi';

export function ProjectProvider({ children }: { children: ReactNode }) {
  const { code, replaceCode } = useEditor();
  const { functionsByName } = useFunctions();
  const [project, setProject] = useState<CurrentProject | null>(null);
  // Código no último salvamento. Um projeto novo começa vazio, sem alterações.
  const [savedCode, setSavedCode] = useState('');

  const saveProject = useCallback(
    async (nome: string) => {
      const input = buildProjectInput(nome, code, functionsByName);
      const { data } = project
        ? await updateProject(project.id, input)
        : await createProject(input);

      setProject({ id: data.id, nome: data.nome });
      // O que foi enviado, e não o código atual: o que for digitado durante o
      // salvamento continua como alteração não salva.
      setSavedCode(input.codigoFonte);
    },
    [code, functionsByName, project],
  );

  const openProject = useCallback(
    ({ id, nome, codigoFonte }: Project) => {
      setProject({ id, nome });
      setSavedCode(codigoFonte);
      // Os blocos vêm do código, pela sincronização do painel (SyncedBlocksPanel).
      replaceCode(codigoFonte);
    },
    [replaceCode],
  );

  const forgetProject = useCallback(
    (id: number) => {
      if (project?.id !== id) return;
      setProject(null);
      // O código continua no editor, mas não está mais guardado em lugar nenhum.
      setSavedCode('');
    },
    [project],
  );

  const hasUnsavedChanges = code !== savedCode;

  // Fechar ou recarregar a aba com alterações não salvas pede confirmação.
  useEffect(() => {
    if (!hasUnsavedChanges) return;

    function warnBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }

    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [hasUnsavedChanges]);

  const value = useMemo(
    () => ({ project, hasUnsavedChanges, saveProject, openProject, forgetProject }),
    [project, hasUnsavedChanges, saveProject, openProject, forgetProject],
  );

  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}
