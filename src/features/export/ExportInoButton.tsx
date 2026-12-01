import { useMemo } from 'react';
import { ToolbarButton } from '../../components/ui/ToolbarButton';
import { useEditor } from '../editor/EditorContext';
import { validateCode } from '../editor/parser';
import { useFunctions } from '../functions/FunctionsContext';
import { useProject } from '../projects/ProjectContext';
import { generateIno, inoFileName } from './generateIno';

function download(fileName: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
  Object.assign(document.createElement('a'), {
    href: url,
    download: fileName,
  }).click();
  setTimeout(() => URL.revokeObjectURL(url));
}

export function ExportInoButton() {
  const { project } = useProject();
  const { code } = useEditor();
  const { functions, functionsByName } = useFunctions();
  const knownNames = useMemo(() => functions.map((fn) => fn.nome), [functions]);
  const { calls, errors } = useMemo(() => validateCode(code, knownNames), [code, knownNames]);

  // Exportar com erro geraria um arquivo diferente do código escrito.
  const blockedReason = errors.length
    ? 'Corrija os erros do código para exportar'
    : !calls.length
      ? 'Escreva um comando para exportar'
      : undefined;

  return (
    <ToolbarButton
      onClick={() =>
        download(inoFileName(project?.nome ?? ''), generateIno(calls, functionsByName))
      }
      disabled={!!blockedReason}
      title={blockedReason}
    >
      Exportar .ino
    </ToolbarButton>
  );
}
