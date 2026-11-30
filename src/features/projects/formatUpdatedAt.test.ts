// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { formatUpdatedAt } from './formatUpdatedAt';

const NOW = new Date('2026-11-30T12:00:00.000Z');

/** Data de `seconds` segundos atrás, em relação a `NOW`. */
const ago = (seconds: number) => new Date(NOW.getTime() - seconds * 1000).toISOString();

describe('formatUpdatedAt', () => {
  it('usa os textos do protótipo', () => {
    expect(formatUpdatedAt(ago(2 * 60 * 60), NOW)).toBe('atualizado há 2 h');
    expect(formatUpdatedAt(ago(24 * 60 * 60), NOW)).toBe('atualizado ontem');
    expect(formatUpdatedAt(ago(3 * 24 * 60 * 60), NOW)).toBe('atualizado há 3 dias');
  });

  it('mostra minutos, meses e anos', () => {
    expect(formatUpdatedAt(ago(5 * 60), NOW)).toBe('atualizado há 5 min.');
    expect(formatUpdatedAt(ago(60 * 24 * 60 * 60), NOW)).toBe('atualizado há 2 meses');
    expect(formatUpdatedAt(ago(2 * 365 * 24 * 60 * 60), NOW)).toBe('atualizado há 2 anos');
  });

  it('diz "agora" para menos de um minuto', () => {
    expect(formatUpdatedAt(ago(20), NOW)).toBe('atualizado agora');
  });

  it('diz "agora" quando o relógio do computador está atrasado', () => {
    expect(formatUpdatedAt(ago(-2 * 60), NOW)).toBe('atualizado agora');
  });
});
