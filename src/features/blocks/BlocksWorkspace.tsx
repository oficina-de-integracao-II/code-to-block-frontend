import * as Blockly from 'blockly/core';
import { useEffect, useRef, type PointerEvent } from 'react';
import './blocklySetup';
import type { BlocklyBlockDefinition } from '../functions/functionsApi';
import { blocksTheme } from './blocksTheme';
import { registerBlocks } from './registerBlocks';
import type { WorkspaceState } from './types';

/** Espaço entre os blocos empilhados, como no protótipo. */
const BLOCK_GAP = 8;

/** Recuo do primeiro bloco para o contorno de 3px não ser cortado na borda. */
const OUTLINE_OFFSET = 2;

/**
 * Rola como uma lista: do topo até o último bloco e, para os blocos mais largos
 * que o painel (nomes longos), até a borda direita do maior. Cada barra some
 * quando tudo cabe naquele sentido. O padrão do Blockly deixa rolar para além
 * dos blocos. Sem zoom, a escala é sempre 1 e as medidas em pixels valem para
 * o workspace.
 */
class ListMetricsManager extends Blockly.MetricsManager {
  override getScrollMetrics(
    _getWorkspaceCoordinates?: boolean,
    view = this.getViewMetrics(),
    content = this.getContentMetrics(),
  ) {
    const contentRight = content.left + content.width + OUTLINE_OFFSET;
    const contentBottom = content.top + content.height + OUTLINE_OFFSET;

    return {
      top: 0,
      left: 0,
      width: Math.max(contentRight, view.width),
      height: Math.max(contentBottom, view.height),
    };
  }
}

// Somente leitura (RF16): sem toolbox, lixeira, menu de contexto e sem mover,
// editar ou excluir blocos. Só a rolagem continua ativa.
const WORKSPACE_OPTIONS: Blockly.BlocklyOptions = {
  readOnly: true,
  renderer: 'zelos',
  theme: blocksTheme,
  move: {
    scrollbars: { horizontal: true, vertical: true },
    drag: true,
    wheel: true,
  },
  zoom: { controls: false, wheel: false, pinch: false },
  sounds: false,
  // Imagens e cursores do Blockly servidos pelo próprio app (cópia de
  // `blockly/media` em `public/`), como o Monaco: sem depender de CDN.
  media: '/blockly-media/',
  plugins: { metricsManager: ListMetricsManager },
};

/** Empilha os blocos de cima para baixo, na ordem em que foram carregados. */
function stackVertically(workspace: Blockly.WorkspaceSvg) {
  let top = OUTLINE_OFFSET;

  for (const block of workspace.getTopBlocks(false)) {
    const { x, y } = block.getRelativeToSurfaceXY();
    block.moveBy(OUTLINE_OFFSET - x, top - y);
    top += block.getHeightWidth().height + BLOCK_GAP;
  }
}

/** Mostra cada barra de rolagem só quando os blocos não cabem naquele sentido. */
function updateScrollbars(workspace: Blockly.WorkspaceSvg) {
  const { scrollWidth, viewWidth, scrollHeight, viewHeight } = workspace.getMetrics();
  workspace.scrollbar?.hScroll?.setContainerVisible(scrollWidth > viewWidth);
  workspace.scrollbar?.vScroll?.setContainerVisible(scrollHeight > viewHeight);
}

/** Classe do bloco ligado à linha do editor (estilo em `index.css`). */
export const TRACED_CLASS = 'code-to-blocks-traced';

/** Quanto o ponteiro pode andar, em pixels, para ainda contar como clique. */
const CLICK_TOLERANCE = 5;

/** Mantém só os blocos dos tipos que podem ser exibidos, na mesma ordem. */
function onlyTypes({ blocks }: WorkspaceState, types: ReadonlySet<string>): WorkspaceState {
  return blocks
    ? { blocks: { ...blocks, blocks: blocks.blocks.filter((block) => types.has(block.type)) } }
    : {};
}

type BlocksWorkspaceProps = {
  state: WorkspaceState;
  /** Definições do catálogo para os tipos de bloco usados no estado. */
  definitions: readonly BlocklyBlockDefinition[];
  highlightedIds?: readonly string[];
  onSelectBlock?: (blockId: string | null) => void;
};

export function BlocksWorkspace({
  state,
  definitions,
  highlightedIds = [],
  onSelectBlock,
}: BlocksWorkspaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const typesRef = useRef<ReadonlySet<string>>(new Set());
  /** Onde o ponteiro foi pressionado, para separar clique de arrasto. */
  const pressRef = useRef<{ x: number; y: number; target: Element } | null>(null);
  // Em texto, para o efeito do destaque só rodar quando os IDs mudam.
  const highlighted = highlightedIds.join(' ');

  // Cria o workspace uma única vez e o descarta ao sair da tela.
  useEffect(() => {
    const container = containerRef.current!;
    const workspace = Blockly.inject(container, WORKSPACE_OPTIONS);
    workspaceRef.current = workspace;

    // Acompanha o tamanho do painel quando o layout muda (janela, colunas).
    const observer = new ResizeObserver(() => {
      Blockly.svgResize(workspace);
      updateScrollbars(workspace);
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      workspace.dispose();
      workspaceRef.current = null;
    };
  }, []);

  // Registra os tipos só quando o catálogo muda, não a cada alteração do
  // código. Precisa vir antes do efeito que carrega os blocos.
  useEffect(() => {
    typesRef.current = registerBlocks(definitions);
  }, [definitions]);

  // Troca os blocos exibidos sempre que o estado ou o catálogo muda.
  useEffect(() => {
    const workspace = workspaceRef.current!;
    Blockly.serialization.workspaces.load(onlyTypes(state, typesRef.current), workspace);
    stackVertically(workspace);
    updateScrollbars(workspace);
  }, [state, definitions]);

  // Precisa vir depois do efeito acima: ao recarregar, os blocos são novos.
  useEffect(() => {
    const workspace = workspaceRef.current!;
    const ids = new Set(highlighted.split(' '));
    const blocks = workspace.getTopBlocks(true);

    for (const block of blocks) {
      if (ids.has(block.id)) block.addClass(TRACED_CLASS);
      else block.removeClass(TRACED_CLASS);
    }

    // Traz para a área visível um destaque que esteja fora dela.
    const first = blocks.find((block) => ids.has(block.id));
    if (first) workspace.scrollBoundsIntoView(first.getBoundingRectangle());
  }, [highlighted, state, definitions]);

  // Em somente leitura o Blockly ignora o ponteiro nos blocos e não informa
  // qual foi clicado: o clique é lido direto do SVG. Na fase de captura, porque
  // o Blockly interrompe a propagação ao terminar o gesto.
  function handlePointerDown({ button, clientX, clientY, target }: PointerEvent) {
    pressRef.current =
      button === 0 ? { x: clientX, y: clientY, target: target as Element } : null;
  }

  function handlePointerUp({ clientX, clientY }: PointerEvent) {
    const press = pressRef.current;
    pressRef.current = null;

    // Arrastar rola o painel e não muda a seleção; a barra de rolagem também não.
    if (!press || Math.hypot(clientX - press.x, clientY - press.y) > CLICK_TOLERANCE) return;
    if (press.target.closest('.blocklyScrollbarVertical')) return;

    onSelectBlock?.(press.target.closest('.blocklyBlock')?.getAttribute('data-id') ?? null);
  }

  return (
    <div
      ref={containerRef}
      data-testid="blocks-workspace"
      className="h-full"
      onPointerDownCapture={handlePointerDown}
      onPointerUpCapture={handlePointerUp}
    />
  );
}
