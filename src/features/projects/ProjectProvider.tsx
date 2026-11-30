import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { useEditor } from '../editor/EditorContext';
import { useFunctions } from '../functions/FunctionsContext';
import { buildProjectInput } from './buildProjectInput';
import { ProjectContext, type CurrentProject } from './ProjectContext';
import { createProject, updateProject } from './projectsApi';

export function ProjectProvider({ children }: { children: ReactNode }) {
  const { code } = useEditor();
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

  const value = useMemo(
    () => ({ project, hasUnsavedChanges: code !== savedCode, saveProject }),
    [project, code, savedCode, saveProject],
  );

  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}
