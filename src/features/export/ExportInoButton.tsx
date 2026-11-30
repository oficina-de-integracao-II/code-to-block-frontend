import { useMemo } from 'react';
import { useEditor } from '../editor/EditorContext';
import { validateCode } from '../editor/parser';
import { useFunctions } from '../functions/FunctionsContext';
import { generateIno, inoFileName } from './generateIno';

function download(fileName: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
  Object.assign(document.createElement('a'), {
    href: url,
    download: fileName,
  }).click();
  setTimeout(() => URL.revokeObjectURL(url));
}

type ExportInoButtonProps = {
  projectName?: string;
};

export function ExportInoButton({ projectName = 'projeto' }: ExportInoButtonProps) {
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
    <button
      type="button"
      onClick={() => download(inoFileName(projectName), generateIno(calls, functionsByName))}
      disabled={!!blockedReason}
      title={blockedReason}
      className="rounded-16 border-[3px] border-ink bg-surface px-6 py-2
        font-heading text-sm font-bold text-ink
        disabled:cursor-not-allowed disabled:opacity-60"
    >
      Exportar .ino
    </button>
  );
}
