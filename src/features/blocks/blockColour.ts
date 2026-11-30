/**
 * Cores dos blocos, num só lugar para o painel (Blockly) e as miniaturas dos
 * projetos (HTML). Este módulo não importa o Blockly, que é carregado sob demanda.
 */

/**
 * Cores do catálogo dadas por matiz (ex.: `colour: 230`) saem claras, como a
 * paleta do protótipo, para o nome em color/ink ficar legível: com saturação
 * 0,45 e brilho 1, todo matiz tem contraste de pelo menos 4,9:1 com o texto.
 * O padrão do Blockly (brilho 0,65) deixa o matiz 230 com 2,7:1.
 */
export const BLOCK_HSV = { saturation: 0.45, value: 1 };

/**
 * Cor da categoria "Outras" do protótipo, para definições sem `colour` (o
 * campo é opcional no catálogo e, sem ele, o Blockly pinta o bloco de preto).
 */
export const DEFAULT_BLOCK_COLOUR = '#73b948';

/** Matiz (0 a 360) em hexadecimal, com a mesma conta do Blockly (`hueToHex`). */
function hueToHex(hue: number) {
  const { saturation, value } = BLOCK_HSV;
  const channel = (offset: number) => {
    const k = (offset + hue / 60) % 6;
    return value - value * saturation * Math.max(0, Math.min(k, 4 - k, 1));
  };

  return `#${[5, 3, 1]
    .map((offset) => Math.round(channel(offset) * 255).toString(16).padStart(2, '0'))
    .join('')}`;
}

/** Cor de um bloco a partir do `colour` da definição do catálogo. */
export function blockColour(colour: unknown) {
  if (typeof colour === 'string' && colour.startsWith('#')) return colour;

  // Como no Blockly, o matiz pode vir como número ou como texto (`"230"`).
  const hue = typeof colour === 'string' && colour.trim() ? Number(colour) : colour;
  return typeof hue === 'number' && Number.isFinite(hue)
    ? hueToHex(hue)
    : DEFAULT_BLOCK_COLOUR;
}
