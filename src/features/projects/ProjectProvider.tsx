import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useEditor } from '../editor/EditorContext';
import { useFunctions } from '../functions/FunctionsContext';
import { buildProjectInput, projectSizeError } from './buildProjectInput';
import { ProjectContext, SaveProjectError, type CurrentProject } from './ProjectContext';
import { createProject, isProjectNotFound, updateProject, type Project } from './projectsApi';

export function ProjectProvider({ children }: { children: ReactNode }) {
  const { code, replaceCode } = useEditor();
  const { functionsByName, loading: catalogLoading, error: catalogError } = useFunctions();
  const [project, setProject] = useState<CurrentProject | null>(null);
  // Código no último salvamento. Um projeto novo começa vazio, sem alterações.
  const [savedCode, setSavedCode] = useState('');
  // Projeto aberto agora, para as respostas que chegam depois de o usuário
  // abrir ou apagar outro: o `project` capturado por elas pode estar velho.
  const openedRef = useRef<CurrentProject | null>(null);

  const changeProject = useCallback((next: CurrentProject | null, nextSavedCode: string) => {
    openedRef.current = next;
    setProject(next);
    setSavedCode(nextSavedCode);
  }, []);

  const saveProject = useCallback(
    async (nome: string) => {
      // Sem o catálogo, nenhuma chamada vira bloco: o projeto iria sem os blocos.
      if (catalogLoading || catalogError) {
        throw new SaveProjectError(
          'Preciso das funções para guardar os blocos. Espere elas carregarem e tente de novo.',
        );
      }

      const input = buildProjectInput(nome, code, functionsByName);
      const sizeError = projectSizeError(input);
      if (sizeError) throw new SaveProjectError(sizeError);

      const request = project ? updateProject(project.id, input) : createProject(input);
      const { data } = await request.catch((error: unknown) => {
        // Apagado em outra aba ou pela API: o próximo "Guardar" cria um projeto
        // novo com o código atual, em vez de repetir o `PUT` que não tem saída.
        if (project && isProjectNotFound(error) && openedRef.current === project) {
          changeProject(null, '');
          throw new SaveProjectError(
            'Esse projeto foi apagado. Clique em "Guardar" para criar um novo com este código.',
          );
        }
        throw error;
      });

      // Outro projeto foi aberto (ou este foi apagado) durante o salvamento: a
      // resposta não é do código que está no editor, e ligá-la a ele faria o
      // próximo "Guardar" sobrescrever o projeto errado.
      if (openedRef.current !== project) return;

      // O que foi enviado, e não o código atual: o que for digitado durante o
      // salvamento continua como alteração não salva.
      changeProject({ id: data.id, nome: data.nome }, input.codigoFonte);
    },
    [catalogError, catalogLoading, changeProject, code, functionsByName, project],
  );

  const openProject = useCallback(
    ({ id, nome, codigoFonte }: Project) => {
      changeProject({ id, nome }, codigoFonte);
      // Os blocos vêm do código, pela sincronização do painel (SyncedBlocksPanel).
      replaceCode(codigoFonte);
    },
    [changeProject, replaceCode],
  );

  const forgetProject = useCallback(
    (id: number) => {
      if (openedRef.current?.id !== id) return;
      // O código continua no editor, mas não está mais guardado em lugar nenhum.
      changeProject(null, '');
    },
    [changeProject],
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
