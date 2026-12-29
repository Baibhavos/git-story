import { readFileSync } from 'node:fs';

export const GITHUB_PROFILE_URL = 'https://github.com/Baibhavos';
export const GITHUB_PROJECT_URL = 'https://github.com/Baibhavos/git-story';
export const BRAND_CREDIT = 'Made by Baibhavos ❤️';

export const BRAND_LOGO_DATA_URI = `data:image/jpeg;base64,${readFileSync(
  new URL('../git-wrapped.jpg', import.meta.url),
).toString('base64')}`;

export function renderBrandLogoHtml(): string {
  return `<a class="brand-logo-link" href="${GITHUB_PROJECT_URL}" target="_blank" rel="noopener noreferrer" aria-label="Git Story on GitHub"><img class="brand-logo" src="${BRAND_LOGO_DATA_URI}" alt="Git Story logo"/></a>`;
}

export function renderBrandCreditHtml(): string {
  return `<a class="brand-credit" href="${GITHUB_PROFILE_URL}" target="_blank" rel="noopener noreferrer">${BRAND_CREDIT}</a>`;
}

export function renderBrandLogoSvg(x: number, y: number, size: number): string {
  return `<a href="${GITHUB_PROJECT_URL}" target="_blank" rel="noopener noreferrer" aria-label="Git Story on GitHub"><image href="${BRAND_LOGO_DATA_URI}" x="${x}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid meet"/></a>`;
}

export function renderBrandCreditSvg(
  x: number,
  y: number,
  fontFamily: string,
  fontSize: number,
): string {
  return `<a href="${GITHUB_PROFILE_URL}" target="_blank" rel="noopener noreferrer"><text x="${x}" y="${y}" text-anchor="end" fill="#85858b" font-family="${fontFamily}" font-size="${fontSize}">${BRAND_CREDIT}</text></a>`;
}
