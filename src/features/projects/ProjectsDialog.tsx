import { useCallback, useEffect, useState } from 'react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Toast } from '../../components/ui/Toast';
import { useFunctions } from '../functions/FunctionsContext';
import { useProject } from './ProjectContext';
import { ProjectsListDialog, type ProjectsListState } from './ProjectsListDialog';
import {
  deleteProject,
  isProjectNotFound,
  listProjects,
  type Project,
  type ProjectPage,
} from './projectsApi';

/** Projetos por página da lista. */
export const PROJECTS_PAGE_SIZE = 5;

/** O que está na tela: a lista ou uma das confirmações (uma de cada vez). */
type View =
  | { kind: 'list' }
  | { kind: 'confirm-delete'; project: Project }
  | { kind: 'confirm-discard'; project: Project };

/** Página carregada, ligada à requisição que a trouxe (`null` quando falhou). */
type Loaded = { key: string; page: ProjectPage | null };

/** Lista, abre e apaga os projetos do usuário (RF18). */
export function ProjectsDialog({ onClose }: { onClose: () => void }) {
  const { hasUnsavedChanges, openProject, forgetProject } = useProject();
  const { functions } = useFunctions();
  const [pageNumber, setPageNumber] = useState(1);
  // Muda para buscar a mesma página de novo (depois de apagar ou de um erro).
  const [reloadCount, setReloadCount] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [view, setView] = useState<View>({ kind: 'list' });
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const dismissDeleteError = useCallback(() => setDeleteFailed(false), []);
  const backToList = useCallback(() => setView({ kind: 'list' }), []);

  const requestKey = `${pageNumber}:${reloadCount}`;

  useEffect(() => {
    let active = true;

    listProjects(pageNumber, PROJECTS_PAGE_SIZE)
      .then(({ data }) => {
        if (active) setLoaded({ key: requestKey, page: data });
      })
      .catch(() => {
        if (active) setLoaded({ key: requestKey, page: null });
      });

    return () => {
      active = false;
    };
  }, [pageNumber, requestKey]);

  const current = loaded?.key === requestKey ? loaded : null;
  const list: ProjectsListState = !current
    ? { status: 'loading' }
    : current.page
      ? { status: 'ready', page: current.page }
      : { status: 'error' };

  function open(project: Project) {
    openProject(project);
    onClose();
  }

  function requestOpen(project: Project) {
    // Abrir troca o código do editor: alterações não salvas seriam perdidas.
    if (hasUnsavedChanges) {
      setView({ kind: 'confirm-discard', project });
    } else {
      open(project);
    }
  }

  async function confirmDelete(project: Project) {
    setIsDeleting(true);

    try {
      // 404: já tinha sido apagado (em outra aba, por exemplo). Segue como
      // apagado, para o cartão sair da lista.
      await deleteProject(project.id).catch((error: unknown) => {
        if (!isProjectNotFound(error)) throw error;
      });
      forgetProject(project.id);
      // Apagar o único projeto da página leva à página anterior.
      const wasLastOnPage = current?.page?.items.length === 1 && pageNumber > 1;
      if (wasLastOnPage) setPageNumber(pageNumber - 1);
      else setReloadCount((count) => count + 1);
    } catch {
      setDeleteFailed(true);
    } finally {
      setIsDeleting(false);
      setView({ kind: 'list' });
    }
  }

  return (
    <>
      {view.kind === 'list' && (
        <ProjectsListDialog
          list={list}
          functions={functions}
          onOpen={requestOpen}
          onDelete={(project) => setView({ kind: 'confirm-delete', project })}
          onChangePage={setPageNumber}
          onRetry={() => setReloadCount((count) => count + 1)}
          onClose={onClose}
        />
      )}

      {view.kind === 'confirm-delete' && (
        <ConfirmDialog
          title={`Apagar "${view.project.nome}"?`}
          message="Isso não pode ser desfeito."
          cancelLabel="Voltar"
          confirmLabel="Apagar"
          isBusy={isDeleting}
          onCancel={backToList}
          onConfirm={() => confirmDelete(view.project)}
        />
      )}

      {view.kind === 'confirm-discard' && (
        <ConfirmDialog
          title="Descartar alterações?"
          message="Você mudou coisas e ainda não guardou."
          cancelLabel="Cancelar"
          confirmLabel="Descartar"
          onCancel={backToList}
          onConfirm={() => open(view.project)}
        />
      )}

      {deleteFailed && (
        <Toast
          type="erro"
          message="Não deu para apagar o projeto. Tente de novo."
          onDismiss={dismissDeleteError}
        />
      )}
    </>
  );
}
