import { useMemo } from 'react';
import type { BlocklyBlockDefinition } from '../functions/functionsApi';
import { BlocksWorkspace } from './BlocksWorkspace';
import type { WorkspaceState } from './types';

/**
 * Tipo próprio da prévia: a definição em edição não substitui, no Blockly, a
 * definição de verdade do mesmo tipo usada no painel.
 */
const PREVIEW_TYPE = 'code_to_blocks_preview';

const PREVIEW_STATE: WorkspaceState = {
  blocks: { languageVersion: 0, blocks: [{ type: PREVIEW_TYPE }] },
};

/** Um bloco desenhado como no painel de blocos, a partir de uma definição. */
export function BlockPreview({ definition }: { definition: BlocklyBlockDefinition }) {
  const definitions = useMemo(() => [{ ...definition, type: PREVIEW_TYPE }], [definition]);

  return (
    // `block-preview`: sem o fundo branco do painel (ver `index.css`).
    <div className="block-preview h-16">
      <BlocksWorkspace state={PREVIEW_STATE} definitions={definitions} />
    </div>
  );
}
