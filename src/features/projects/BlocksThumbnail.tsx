import blockIcon from '../../assets/icons/block-icon.svg';
import { blockColour } from '../blocks/blockColour';
import type { WorkspaceState } from '../blocks/types';
import type { FunctionSummary } from '../functions/functionsApi';

/** Quantos blocos aparecem na miniatura, como no protótipo. */
const MAX_BLOCKS = 3;

type BlocksThumbnailProps = {
  state: WorkspaceState;
  functions: readonly FunctionSummary[];
};

/**
 * Primeiros blocos do projeto, em miniatura (frame "S06 Com projetos"). É só
 * ilustração: o nome do projeto ao lado já identifica o cartão.
 */
export function BlocksThumbnail({ state, functions }: BlocksThumbnailProps) {
  const byType = new Map(functions.map((fn) => [fn.blocoDefinicao.type, fn]));
  const blocks = (state.blocks?.blocks ?? [])
    .flatMap((block) => byType.get(block.type) ?? [])
    .slice(0, MAX_BLOCKS);

  // Sem blocos, não ocupa espaço: no cartão empilhado do celular sobraria uma linha vazia.
  if (!blocks.length) return null;

  return (
    <div aria-hidden="true" className="flex shrink-0 items-center gap-1.5">
      {blocks.map((fn, index) => (
        <span
          key={index}
          style={{ backgroundColor: blockColour(fn.blocoDefinicao.colour) }}
          className="flex items-center gap-[4.4px] rounded-[8.8px] border-[1.65px] border-ink
                     px-[8.8px] py-[6.6px]"
        >
          <img src={blockIcon} alt="" className="size-[11px]" />
          <span className="font-heading text-[9.9px] font-bold whitespace-nowrap text-ink">
            {fn.nome}();
          </span>
        </span>
      ))}
    </div>
  );
}
