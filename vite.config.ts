import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      // O Monaco traz uma cópia própria do DOMPurify, que o `overrides` do
      // package.json não alcança. Aponta essa cópia para o pacote instalado.
      { find: /^\.\/dompurify\/dompurify\.js$/, replacement: 'dompurify' },
    ],
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    globals: false,
    exclude: [
      'e2e/**',
      '**/node_modules/**',
      '**/dist/**',
    ],
    coverage: {
      provider: 'v8',
      // Todo o código do app conta, inclusive arquivos que nenhum teste importa.
      // Fora: os utilitários de teste, os tipos e o ponto de entrada (`main.tsx`).
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/test/**', '**/*.d.ts', 'src/main.tsx'],
      // O resumo em `coverage-summary.txt` vai para o resumo da execução no CI.
      reporter: ['text', ['text-summary', { file: 'coverage-summary.txt' }], 'html'],
      // Cobertura mínima: o `npm run test:cov` falha abaixo disso, e o CI junto.
      // Os módulos centrais têm um piso próprio, para uma queda neles não ficar
      // escondida pelo total acima de 90%.
      thresholds: {
        statements: 90,
        branches: 90,
        functions: 90,
        lines: 90,
        'src/features/editor/**': {
          statements: 70,
          branches: 70,
          functions: 70,
          lines: 70,
        },
        'src/features/blocks/**': {
          statements: 70,
          branches: 70,
          functions: 70,
          lines: 70,
        },
        'src/features/editor/parser/**': {
          statements: 90,
          branches: 90,
          functions: 90,
          lines: 90,
        },
      },
    },
  },
});