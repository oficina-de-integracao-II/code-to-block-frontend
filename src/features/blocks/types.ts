import type { serialization } from 'blockly/core';

/** Estado do workspace no formato de `Blockly.serialization.workspaces.save`. */
export type WorkspaceState = {
  blocks?: {
    languageVersion: number;
    blocks: serialization.blocks.State[];
  };
};

/** Workspace sem blocos, enquanto nenhuma função foi invocada no editor. */
export const EMPTY_WORKSPACE: WorkspaceState = {};
