import { useMemo } from 'react';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useEditor } from '../editor/EditorContext';
import { validateCode } from '../editor/parser';
import { useFunctions } from '../functions/FunctionsContext';
import { BlocksPanel } from './BlocksPanel';

/**
 * Pausa na digitação antes de atualizar os blocos. Evita redesenhar o painel a
 * cada tecla e deixa folga para o limite de 1 segundo (RNF01).
 */
export const SYNC_DELAY_MS = 300;

/**
 * Painel de blocos ligado ao editor (RF12, RF15). Só as chamadas válidas viram
 * blocos: um comando com erro não remove os demais (RF11), e o erro é
 * sublinhado no editor (`useErrorMarkers`).
 */
export function SyncedBlocksPanel() {
  const { code } = useEditor();
  const { functions } = useFunctions();
  const debouncedCode = useDebouncedValue(code, SYNC_DELAY_MS);
  const knownNames = useMemo(() => functions.map((fn) => fn.nome), [functions]);
  // Recalcula também quando o catálogo chega depois de o código já existir.
  const { calls } = useMemo(
    () => validateCode(debouncedCode, knownNames),
    [debouncedCode, knownNames],
  );

  return <BlocksPanel calls={calls} />;
}
