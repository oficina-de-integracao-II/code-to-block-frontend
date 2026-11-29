import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useEditor } from '../editor/EditorContext';
import { validateCode } from '../editor/parser';
import { useFunctions } from '../functions/FunctionsContext';
import { BlocksPanel } from './BlocksPanel';
import { blockIdFor } from './mapCallsToBlocks';

/**
 * Pausa na digitação antes de atualizar os blocos. Evita redesenhar o painel a
 * cada tecla e deixa folga para o limite de 1 segundo (RNF01).
 */
export const SYNC_DELAY_MS = 300;

/**
 * Painel de blocos ligado ao editor (RF12, RF15). Só as chamadas válidas viram
 * blocos: um comando com erro não remove os demais (RF11), e o erro é
 * sublinhado no editor (`useErrorMarkers`).
 *
 * Também liga cada bloco à linha de origem (RF15), nos dois sentidos: o bloco
 * clicado destaca a linha, e a linha do cursor destaca os blocos dela.
 */
export function SyncedBlocksPanel() {
  const { code, cursorLine, tracedRange, setTracedRange } = useEditor();
  const panelRef = useRef<HTMLDivElement>(null);
  const { functions } = useFunctions();
  const debouncedCode = useDebouncedValue(code, SYNC_DELAY_MS);
  const knownNames = useMemo(() => functions.map((fn) => fn.nome), [functions]);
  // Recalcula também quando o catálogo chega depois de o código já existir.
  const { calls } = useMemo(
    () => validateCode(debouncedCode, knownNames),
    [debouncedCode, knownNames],
  );

  // Um bloco clicado vale mais que o cursor, até a seleção dele acabar.
  const highlightedIds = useMemo(
    () =>
      calls.flatMap((call, index) => {
        const traced = tracedRange
          ? call.start.line === tracedRange.start.line &&
            call.start.column === tracedRange.start.column
          : cursorLine !== null && call.start.line <= cursorLine && cursorLine <= call.end.line;
        return traced ? [blockIdFor(index)] : [];
      }),
    [calls, cursorLine, tracedRange],
  );

  const selectBlock = useCallback(
    (blockId: string | null) => {
      const call = calls.find((_, index) => blockIdFor(index) === blockId);
      setTracedRange(call ? { start: call.start, end: call.end } : null);
    },
    [calls, setTracedRange],
  );

  // Um clique fora dos blocos encerra a seleção. Dentro do workspace quem
  // decide é o `BlocksWorkspace`, que distingue bloco, área vazia e arrasto.
  useEffect(() => {
    if (!tracedRange) return;

    function clearOnOutsideClick({ target }: PointerEvent) {
      const workspace = panelRef.current?.querySelector('[data-testid="blocks-workspace"]');
      if (!workspace?.contains(target as Node)) setTracedRange(null);
    }

    // Na captura, para valer mesmo que outro componente pare a propagação.
    document.addEventListener('pointerdown', clearOnOutsideClick, true);
    return () => document.removeEventListener('pointerdown', clearOnOutsideClick, true);
  }, [tracedRange, setTracedRange]);

  return (
    <div ref={panelRef} className="h-full">
      <BlocksPanel calls={calls} highlightedIds={highlightedIds} onSelectBlock={selectBlock} />
    </div>
  );
}
