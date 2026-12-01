import { useCallback, useState } from 'react';
import { ToolbarButton } from '../../components/ui/ToolbarButton';
import { ProjectsDialog } from './ProjectsDialog';

/** Botão "Projetos" da barra superior: abre a lista dos projetos guardados. */
export function ProjectsButton() {
  const [isOpen, setIsOpen] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);

  return (
    <>
      <ToolbarButton onClick={() => setIsOpen(true)}>Projetos</ToolbarButton>
      {isOpen && <ProjectsDialog onClose={close} />}
    </>
  );
}
