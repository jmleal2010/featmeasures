import { darken, getContrastRatio } from '@mui/material/styles';

/** Caracteres del logo ya en base64. Va con los demás datos del panel, que tienen poco sitio. */
export const MAX_LOGO = 100_000;

/** Solo PNG o JPG: un SVG puede llevar código dentro */
export const LOGO_FORMAT = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/;

const MIN_CONTRAST = 4.5; // AA para texto normal

/** El color de la marca para escribir sobre blanco: lo oscurece solo lo justo para que se lea. */
export function readableColor(color: string) {
  for (let amount = 0; amount < 1; amount += 0.05) {
    const text = amount ? darken(color, amount) : color;
    if (getContrastRatio(text, '#fff') >= MIN_CONTRAST) return text;
  }
  return '#000';
}
