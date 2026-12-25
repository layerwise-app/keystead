import { config } from '~/config';

const kebab = (value: string) =>
  value.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** Colors and fonts from `src/config.ts`, as the variables the styles read. */
export const themeCss = `:root{${[
  ...Object.entries(config.theme.colors).map(
    ([name, value]) => `--ks-${kebab(name)}:${value}`
  ),
  `--ks-display:${config.theme.fonts.display}`,
  `--ks-text:${config.theme.fonts.text}`
].join(';')}}`;
