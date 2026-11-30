const formatter = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto', style: 'short' });

/** Da maior para a menor unidade, com o tamanho de cada uma em segundos. */
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60 * 60],
  ['month', 30 * 24 * 60 * 60],
  ['day', 24 * 60 * 60],
  ['hour', 60 * 60],
  ['minute', 60],
];

/**
 * Quando o projeto foi guardado, como no protótipo: "atualizado há 2 h",
 * "atualizado ontem", "atualizado há 3 dias".
 */
export function formatUpdatedAt(isoDate: string, now = new Date()) {
  // Com o relógio do computador atrasado, a data do servidor fica no futuro:
  // conta como agora.
  const seconds = Math.min(0, (new Date(isoDate).getTime() - now.getTime()) / 1000);
  const [unit, size] = UNITS.find(([, unitSize]) => Math.abs(seconds) >= unitSize) ?? [];

  return unit && size
    ? `atualizado ${formatter.format(Math.round(seconds / size), unit)}`
    : 'atualizado agora';
}
