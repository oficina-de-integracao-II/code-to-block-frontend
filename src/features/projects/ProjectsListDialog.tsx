import { useId } from 'react';
import closeIcon from '../../assets/icons/x.svg';
import happyBeep from '../../assets/mascot/beep-happy.svg';
import sadBeep from '../../assets/mascot/beep-sad.svg';
import { Button } from '../../components/ui/Button';
import { useModalDialog } from '../../hooks/useModalDialog';
import type { FunctionSummary } from '../functions/functionsApi';
import { ProjectCard } from './ProjectCard';
import { ProjectsLoading } from './ProjectsLoading';
import type { Project, ProjectPage } from './projectsApi';

export type ProjectsListState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; page: ProjectPage };

type ProjectsListDialogProps = {
  list: ProjectsListState;
  functions: readonly FunctionSummary[];
  onOpen: (project: Project) => void;
  onDelete: (project: Project) => void;
  onChangePage: (page: number) => void;
  onRetry: () => void;
  onClose: () => void;
};

/** Diálogo "Meus projetos" (frames "S06 Com projetos", "S06 Vazio" e "S06 Carregando"). */
export function ProjectsListDialog({
  list,
  functions,
  onOpen,
  onDelete,
  onChangePage,
  onRetry,
  onClose,
}: ProjectsListDialogProps) {
  const { dialogRef, titleRef } = useModalDialog(onClose);
  const titleId = useId();

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-40 bg-[rgba(13,20,38,0.55)]"
      />

      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100%-32px)]
                   w-[min(640px,calc(100%-32px))] -translate-x-1/2 -translate-y-1/2 flex-col
                   overflow-hidden rounded-[24px] border-[3px] border-[#1c2645] bg-surface
                   shadow-[0px_6px_0px_0px_#1c2645]"
      >
        <header className="flex items-center justify-between px-8 py-6">
          <h2
            ref={titleRef}
            id={titleId}
            tabIndex={-1}
            className="font-heading text-2xl font-bold text-ink outline-none"
          >
            Meus projetos
          </h2>
          <button type="button" aria-label="Fechar" onClick={onClose} className="cursor-pointer">
            <img src={closeIcon} alt="" className="size-6" />
          </button>
        </header>
        <div className="h-0.5 shrink-0 bg-divider" />

        {list.status === 'loading' && (
          <div className="px-8 pt-6 pb-8">
            <ProjectsLoading />
          </div>
        )}

        {list.status === 'error' && (
          <div className="flex flex-col items-center gap-4 px-8 py-12 text-center">
            <img src={sadBeep} alt="" className="size-[72px]" />
            <p className="text-lg text-ink">Não deu para buscar seus projetos.</p>
            <div>
              <Button type="button" styleVariant="secundario" onClick={onRetry}>
                Tentar de novo
              </Button>
            </div>
          </div>
        )}

        {list.status === 'ready' && list.page.total === 0 && (
          <div className="flex flex-col items-center gap-4 px-8 py-12 text-center">
            <img src={happyBeep} alt="" className="size-24" />
            <p className="text-lg text-ink">Você ainda não guardou nenhum projeto.</p>
            <p className="text-lg text-ink-muted">Que tal criar o primeiro?</p>
            <div>
              <Button type="button" onClick={onClose}>
                Ir para a área de trabalho
              </Button>
            </div>
          </div>
        )}

        {list.status === 'ready' && list.page.total > 0 && (
          <>
            <ul className="flex flex-col gap-4 overflow-y-auto px-8 py-6">
              {list.page.items.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  functions={functions}
                  onOpen={onOpen}
                  onDelete={onDelete}
                />
              ))}
            </ul>
            <Pagination page={list.page} onChangePage={onChangePage} />
          </>
        )}
      </section>
    </>
  );
}

function Pagination({
  page: { page, limit, total },
  onChangePage,
}: {
  page: ProjectPage;
  onChangePage: (page: number) => void;
}) {
  const pageCount = Math.max(1, Math.ceil(total / limit));
  const linkClasses = 'cursor-pointer disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <nav
      aria-label="Páginas de projetos"
      className="flex shrink-0 items-center justify-center gap-3 px-8 py-4 text-sm text-ink-muted"
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChangePage(page - 1)}
        className={linkClasses}
      >
        ‹ Anterior
      </button>
      <span>
        Página {page} de {pageCount}
      </span>
      <button
        type="button"
        disabled={page >= pageCount}
        onClick={() => onChangePage(page + 1)}
        className={linkClasses}
      >
        Próxima ›
      </button>
    </nav>
  );
}
