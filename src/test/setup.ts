import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, vi } from 'vitest';
import { server } from './server';

// O Monaco não roda no jsdom: usamos um <textarea> no lugar (ver monacoMock).
vi.mock('@monaco-editor/react', async () => {
  const { MockMonacoEditor } = await import('./monacoMock');
  return { default: MockMonacoEditor };
});
vi.mock('../features/editor/monacoSetup', () => ({}));

// O Blockly roda no jsdom, mas usa duas APIs que ele não implementa: o
// ResizeObserver (tamanho do painel) e o canvas (medida do texto). Sem o
// canvas, o Blockly mede o texto de outro jeito; o stub só evita o aviso.
// Os testes em ambiente `node` (sem DOM) não precisam disso.
if (typeof window !== 'undefined') {
  class ResizeObserverMock {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', ResizeObserverMock);
  HTMLCanvasElement.prototype.getContext = () => null;
}

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  server.resetHandlers();
  cleanup();
});

afterAll(() => {
  server.close();
});