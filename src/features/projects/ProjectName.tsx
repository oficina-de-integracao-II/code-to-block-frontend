import unsavedDot from '../../assets/icons/unsaved-dot.svg';
import { useProject } from './ProjectContext';

/** Nome do projeto na barra superior, com o ponto de alterações não salvas. */
export function ProjectName() {
  const { project, hasUnsavedChanges } = useProject();
  const name = project?.nome ?? 'Projeto sem nome';

  return (
    <div className="flex min-w-0 items-center gap-2">
      {/* Uma linha só, como no protótipo: nomes longos (até 100 caracteres)
          terminam em reticências e aparecem inteiros ao passar o mouse. */}
      <p title={name} className="truncate font-heading text-lg font-bold text-ink">
        {name}
      </p>
      {/* O aviso por extenso fica em `UnsavedChangesNotice`. */}
      {hasUnsavedChanges && <img src={unsavedDot} alt="" className="size-2.5 shrink-0" />}
    </div>
  );
}
