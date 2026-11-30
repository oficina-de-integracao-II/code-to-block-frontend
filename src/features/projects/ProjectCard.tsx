import trashIcon from '../../assets/icons/trash.svg';
import { Button } from '../../components/ui/Button';
import type { FunctionSummary } from '../functions/functionsApi';
import { BlocksThumbnail } from './BlocksThumbnail';
import { formatUpdatedAt } from './formatUpdatedAt';
import type { Project } from './projectsApi';

type ProjectCardProps = {
  project: Project;
  functions: readonly FunctionSummary[];
  onOpen: (project: Project) => void;
  onDelete: (project: Project) => void;
};

/** Cartão de um projeto na lista (frame "S06 Com projetos"). */
export function ProjectCard({ project, functions, onOpen, onDelete }: ProjectCardProps) {
  return (
    // Em telas estreitas o cartão empilha, para o nome não ficar espremido ao lado dos botões.
    <li
      className="flex items-center gap-4 rounded-16 bg-[#f5f7fc] p-4
                 max-sm:flex-col max-sm:items-stretch"
    >
      <BlocksThumbnail state={project.estadoBlocos} functions={functions} />

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 title={project.nome} className="truncate font-heading text-lg font-bold text-ink">
          {project.nome}
        </h3>
        <p className="text-sm text-ink-muted">{formatUpdatedAt(project.atualizadoEm)}</p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <div>
          <Button
            type="button"
            styleVariant="secundario"
            aria-label={`Abrir "${project.nome}"`}
            onClick={() => onOpen(project)}
          >
            Abrir
          </Button>
        </div>
        <button
          type="button"
          aria-label={`Apagar "${project.nome}"`}
          onClick={() => onDelete(project)}
          className="cursor-pointer rounded-16 border-[3px] border-[#1c2645] bg-surface p-3"
        >
          <img src={trashIcon} alt="" className="size-6" />
        </button>
      </div>
    </li>
  );
}
