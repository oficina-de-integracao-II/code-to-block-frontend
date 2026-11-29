import * as Blockly from 'blockly/core';
import { useEffect, useRef } from 'react';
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
 * Rola como uma lista: do topo até o último bloco, e a barra some quando tudo
 * cabe no painel. O padrão do Blockly deixa rolar para além dos blocos. Sem
 * zoom, a escala é sempre 1 e as medidas em pixels valem para o workspace.
 */
class ListMetricsManager extends Blockly.MetricsManager {
  override getScrollMetrics(
    _getWorkspaceCoordinates?: boolean,
    view = this.getViewMetrics(),
    content = this.getContentMetrics(),
  ) {
    const contentBottom = content.top + content.height + OUTLINE_OFFSET;

    return { top: 0, left: 0, width: view.width, height: Math.max(contentBottom, view.height) };
  }
}

// Somente leitura (RF16): sem toolbox, lixeira, menu de contexto e sem mover,
// editar ou excluir blocos. Só a rolagem vertical continua ativa.
const WORKSPACE_OPTIONS: Blockly.BlocklyOptions = {
  readOnly: true,
  renderer: 'zelos',
  theme: blocksTheme,
  move: {
    scrollbars: { horizontal: false, vertical: true },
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

/** Mostra a barra de rolagem só quando os blocos não cabem no painel. */
function updateScrollbar(workspace: Blockly.WorkspaceSvg) {
  const { scrollHeight, viewHeight } = workspace.getMetrics();
  workspace.scrollbar?.setContainerVisible(scrollHeight > viewHeight);
}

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
};

export function BlocksWorkspace({ state, definitions }: BlocksWorkspaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const typesRef = useRef<ReadonlySet<string>>(new Set());

  // Cria o workspace uma única vez e o descarta ao sair da tela.
  useEffect(() => {
    const container = containerRef.current!;
    const workspace = Blockly.inject(container, WORKSPACE_OPTIONS);
    workspaceRef.current = workspace;

    // Acompanha o tamanho do painel quando o layout muda (janela, colunas).
    const observer = new ResizeObserver(() => {
      Blockly.svgResize(workspace);
      updateScrollbar(workspace);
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
    updateScrollbar(workspace);
  }, [state, definitions]);

  return <div ref={containerRef} data-testid="blocks-workspace" className="h-full" />;
}
