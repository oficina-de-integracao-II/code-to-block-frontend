import { render } from '@testing-library/react';
import * as Blockly from 'blockly/core';
import { beforeAll, describe, expect, it, onTestFinished, vi } from 'vitest';
import { BlocksWorkspace } from './BlocksWorkspace';
import type { WorkspaceState } from './types';

beforeAll(() => {
  Blockly.common.defineBlocksWithJsonArray([
    { type: 'andar', message0: 'Andar();', previousStatement: null, nextStatement: null },
    { type: 'pare', message0: 'Pare();', previousStatement: null, nextStatement: null },
  ]);
});

function stateWith(...types: string[]): WorkspaceState {
  return { blocks: { languageVersion: 0, blocks: types.map((type) => ({ type })) } };
}

function renderWorkspace(state: WorkspaceState) {
  const view = render(<BlocksWorkspace state={state} />);
  const workspace = Blockly.getMainWorkspace() as Blockly.WorkspaceSvg;

  return { ...view, workspace };
}

function saved(workspace: Blockly.WorkspaceSvg) {
  return Blockly.serialization.workspaces.save(workspace);
}

/** Arrasta o elemento como o mouse faria: aperta, move para longe e solta. */
function drag(element: Element) {
  const pointer = { bubbles: true, pointerId: 1, isPrimary: true, button: 0, buttons: 1 };
  element.dispatchEvent(new PointerEvent('pointerdown', { ...pointer, clientX: 10, clientY: 10 }));
  document.dispatchEvent(new PointerEvent('pointermove', { ...pointer, clientX: 100, clientY: 200 }));
  document.dispatchEvent(new PointerEvent('pointermove', { ...pointer, clientX: 150, clientY: 300 }));
  document.dispatchEvent(
    new PointerEvent('pointerup', { ...pointer, buttons: 0, clientX: 150, clientY: 300 }),
  );
}

// O Blockly reconhece os atalhos de excluir pelo `keyCode`.
const DELETE_KEYS = [
  ['Delete', 46],
  ['Backspace', 8],
] as const;

/** Seleciona o bloco e aperta a tecla, como o usuário faria. */
function pressKey(block: Blockly.BlockSvg, [key, keyCode]: (typeof DELETE_KEYS)[number]) {
  Blockly.getFocusManager().focusNode(block);
  block.getSvgRoot().dispatchEvent(new KeyboardEvent('keydown', { key, keyCode, bubbles: true }));
}

describe('BlocksWorkspace', () => {
  it('cria o workspace em modo somente leitura, sem toolbox nem lixeira', () => {
    const { workspace } = renderWorkspace(stateWith('andar'));
    const [block] = workspace.getTopBlocks(false);

    expect(workspace.isReadOnly()).toBe(true);
    expect(workspace.getToolbox()).toBeNull();
    expect(workspace.trashcan).toBeNull();
    expect(block.isMovable()).toBe(false);
    expect(block.isDeletable()).toBe(false);
    expect(block.isEditable()).toBe(false);
  });

  it('empilha os blocos verticalmente, na ordem do estado, a 8px um do outro', () => {
    const { workspace } = renderWorkspace(stateWith('andar', 'pare', 'andar'));
    const [first, second, third] = workspace.getTopBlocks(false);

    expect(workspace.getTopBlocks(true).map((block) => block.type)).toEqual([
      'andar',
      'pare',
      'andar',
    ]);
    expect(first.getRelativeToSurfaceXY()).toMatchObject({ x: 2, y: 2 });
    expect(second.getRelativeToSurfaceXY()).toMatchObject({
      x: 2,
      y: 2 + first.getHeightWidth().height + 8,
    });
    expect(third.getRelativeToSurfaceXY().y).toBe(
      second.getRelativeToSurfaceXY().y + second.getHeightWidth().height + 8,
    );
  });

  it('tentar arrastar um bloco não altera o estado', () => {
    const { workspace } = renderWorkspace(stateWith('andar', 'pare'));
    const before = saved(workspace);
    const [block] = workspace.getTopBlocks(false);

    drag(block.getSvgRoot());

    expect(saved(workspace)).toEqual(before);
  });

  it('tentar excluir um bloco pelo teclado não altera o estado', () => {
    const { workspace } = renderWorkspace(stateWith('andar', 'pare'));
    const before = saved(workspace);
    const [block] = workspace.getTopBlocks(false);

    for (const deleteKey of DELETE_KEYS) pressKey(block, deleteKey);

    expect(workspace.getAllBlocks(false)).toHaveLength(2);
    expect(saved(workspace)).toEqual(before);
  });

  // Controle dos dois testes acima: num workspace editável, os mesmos eventos
  // movem e excluem blocos, então lá é o somente leitura que os bloqueia.
  it('os mesmos eventos movem e excluem blocos num workspace editável', () => {
    const container = document.body.appendChild(document.createElement('div'));
    const workspace = Blockly.inject(container, { renderer: 'zelos' });
    // O foco do Blockly é global e pode ter ficado num bloco de outro teste.
    Blockly.getFocusManager().focusTree(workspace);
    onTestFinished(() => {
      workspace.dispose();
      container.remove();
    });
    Blockly.serialization.workspaces.load(stateWith('andar', 'pare', 'andar'), workspace);
    const [first, second, third] = workspace.getTopBlocks(false);
    const start = first.getRelativeToSurfaceXY();

    drag(first.getSvgRoot());
    expect(first.getRelativeToSurfaceXY()).not.toEqual(start);

    pressKey(second, DELETE_KEYS[0]);
    pressKey(third, DELETE_KEYS[1]);
    expect(workspace.getAllBlocks(false)).toEqual([first]);
  });

  it('troca os blocos exibidos quando o estado muda', () => {
    const { workspace, rerender } = renderWorkspace(stateWith('andar'));

    rerender(<BlocksWorkspace state={stateWith('pare', 'pare')} />);

    expect(workspace.getTopBlocks(true).map((block) => block.type)).toEqual(['pare', 'pare']);
  });

  it('acompanha o tamanho do painel e mostra a barra só quando os blocos não cabem', () => {
    let notifyResize = () => {};
    const OriginalResizeObserver = globalThis.ResizeObserver;
    // Volta o mock do setup mesmo se o teste falhar, sem afetar os seguintes.
    onTestFinished(() => {
      vi.stubGlobal('ResizeObserver', OriginalResizeObserver);
    });
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          notifyResize = callback;
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );

    const { workspace, rerender } = renderWorkspace(stateWith('andar'));
    const svg = workspace.getParentSvg();
    const scrollbar = svg.parentElement!.querySelector('.blocklyScrollbarVertical')!;
    Object.defineProperties(svg.parentElement, {
      offsetWidth: { configurable: true, value: 440 },
      offsetHeight: { configurable: true, value: 640 },
    });

    notifyResize();

    expect(svg).toHaveAttribute('width', '440px');
    expect(svg).toHaveAttribute('height', '640px');
    expect(scrollbar).toHaveAttribute('display', 'none');

    rerender(<BlocksWorkspace state={stateWith(...Array<string>(20).fill('andar'))} />);

    expect(scrollbar).not.toHaveAttribute('display', 'none');
  });

  it('busca as imagens e os cursores do Blockly no próprio app', () => {
    renderWorkspace(stateWith('andar'));
    const css = document.getElementById('blockly-common-style')!.textContent;

    expect(css).toContain('url("/blockly-media/handdelete.cur")');
    expect(css).not.toContain('blockly.com');
  });

  it('descarta o workspace ao sair da tela', () => {
    const { workspace, unmount } = renderWorkspace(stateWith('andar'));

    unmount();

    expect(Blockly.Workspace.getById(workspace.id)).toBeNull();
  });
});
