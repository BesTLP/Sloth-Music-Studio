import type { BookAppearance, Composer } from '../data/types';
import { assetUrl } from './assetUrl';

const DESIGN_FULL_BOOK_MAP: Record<string, { file: string; defaultCoverColor: string }> = {
  bach: { file: 'assets/design/book-bach-full.png', defaultCoverColor: '#16273E' },
};

const DESIGN_ANTIQUE_COVER_MAP: Record<string, { file: string; defaultCoverColor: string }> = {
  monteverdi: { file: 'assets/design/cover-monteverdi.jpg', defaultCoverColor: '#5E1E24' },
  handel: { file: 'assets/design/cover-handel.jpg', defaultCoverColor: '#48523A' },
  vivaldi: { file: 'assets/design/cover-vivaldi.jpg', defaultCoverColor: '#8A3321' },
  rameau: { file: 'assets/design/cover-rameau.jpg', defaultCoverColor: '#B87814' },
  couperin: { file: 'assets/design/cover-couperin.jpg', defaultCoverColor: '#1C3958' },
  corelli: { file: 'assets/design/cover-corelli.jpg', defaultCoverColor: '#762521' },
  purcell: { file: 'assets/design/cover-purcell.jpg', defaultCoverColor: '#262322' },
  scarlatti: { file: 'assets/design/cover-scarlatti.jpg', defaultCoverColor: '#4A573B' },
  telemann: { file: 'assets/design/cover-telemann.jpg', defaultCoverColor: '#4E3422' },
  haydn: { file: 'assets/design/cover-haydn.jpg', defaultCoverColor: '#7C3828' },
  mozart: { file: 'assets/design/cover-mozart.jpg', defaultCoverColor: '#1E3A5C' },
  beethoven: { file: 'assets/design/cover-beethoven.jpg', defaultCoverColor: '#2B292B' },
  schubert: { file: 'assets/design/cover-schubert.jpg', defaultCoverColor: '#5D2F3A' },
  chopin: { file: 'assets/design/cover-chopin.jpg', defaultCoverColor: '#223B45' },
  debussy: { file: 'assets/design/cover-debussy.jpg', defaultCoverColor: '#2C5252' },
  ravel: { file: 'assets/design/cover-ravel.jpg', defaultCoverColor: '#1E3354' },
};

const DESIGN_SPINE_MAP: Record<string, { file: string; defaultSpineColor: string; widthPx: number; heightPx: number }> = {
  monteverdi: { file: 'assets/design/spine-monteverdi.png', defaultSpineColor: '#6A2229', widthPx: 65, heightPx: 522 },
  bach: { file: 'assets/design/spine-bach.png', defaultSpineColor: '#1A2D46', widthPx: 64, heightPx: 526 },
  handel: { file: 'assets/design/spine-handel.png', defaultSpineColor: '#555F45', widthPx: 68, heightPx: 528 },
  vivaldi: { file: 'assets/design/spine-vivaldi.png', defaultSpineColor: '#963A26', widthPx: 64, heightPx: 520 },
  rameau: { file: 'assets/design/spine-rameau.png', defaultSpineColor: '#C88416', widthPx: 62, heightPx: 513 },
  couperin: { file: 'assets/design/spine-couperin.png', defaultSpineColor: '#224468', widthPx: 61, heightPx: 522 },
  corelli: { file: 'assets/design/spine-corelli.png', defaultSpineColor: '#812924', widthPx: 65, heightPx: 518 },
  purcell: { file: 'assets/design/spine-purcell.png', defaultSpineColor: '#302B29', widthPx: 61, heightPx: 523 },
  scarlatti: { file: 'assets/design/spine-scarlatti.png', defaultSpineColor: '#566545', widthPx: 68, heightPx: 519 },
  telemann: { file: 'assets/design/spine-telemann.png', defaultSpineColor: '#5B3D28', widthPx: 65, heightPx: 520 },
  haydn: { file: 'assets/design/spine-haydn.png', defaultSpineColor: '#8B412F', widthPx: 65, heightPx: 518 },
  mozart: { file: 'assets/design/spine-mozart.png', defaultSpineColor: '#254670', widthPx: 61, heightPx: 522 },
  beethoven: { file: 'assets/design/spine-beethoven.png', defaultSpineColor: '#363336', widthPx: 61, heightPx: 524 },
  schubert: { file: 'assets/design/spine-schubert.png', defaultSpineColor: '#6E3845', widthPx: 65, heightPx: 520 },
  chopin: { file: 'assets/design/spine-chopin.png', defaultSpineColor: '#2A4854', widthPx: 68, heightPx: 519 },
  debussy: { file: 'assets/design/spine-debussy.png', defaultSpineColor: '#356161', widthPx: 68, heightPx: 527 },
  ravel: { file: 'assets/design/spine-ravel.png', defaultSpineColor: '#263E74', widthPx: 64, heightPx: 521 },
};

export function getDesignExactFullBookImage(composer: Composer): string | null {
  if (composer.appearance.coverImageUrl) return null;
  const hit = DESIGN_FULL_BOOK_MAP[composer.id];
  if (!hit) return null;
  if (composer.appearance.coverColor.toLowerCase() !== hit.defaultCoverColor.toLowerCase()) return null;
  return assetUrl(hit.file);
}

export function getDesignAntiqueCoverImage(composer: Composer): string | null {
  if (composer.appearance.coverImageUrl) return null;
  const hit = DESIGN_ANTIQUE_COVER_MAP[composer.id];
  if (!hit) return null;
  if (composer.appearance.coverColor.toLowerCase() !== hit.defaultCoverColor.toLowerCase()) return null;
  return assetUrl(hit.file);
}

export function getDesignExactSpineAsset(composer: Composer): { src: string; widthPx: number; heightPx: number } | null {
  const hit = DESIGN_SPINE_MAP[composer.id];
  if (!hit) return null;
  if (composer.appearance.spineColor.toLowerCase() !== hit.defaultSpineColor.toLowerCase()) return null;
  return { src: assetUrl(hit.file), widthPx: hit.widthPx, heightPx: hit.heightPx };
}

export function getSpineOrnamentSvg(kind: BookAppearance['spineOrnament'], color = '#DFB66A'): string {
  switch (kind) {
    case 'sunburst':
      return `<g stroke="${color}" stroke-width="1.4" fill="none">
        <line x1="24" y1="30" x2="24" y2="8"/><line x1="24" y1="30" x2="10" y2="12"/><line x1="24" y1="30" x2="38" y2="12"/>
        <line x1="24" y1="30" x2="16" y2="9"/><line x1="24" y1="30" x2="32" y2="9"/>
        <path d="M 10 30 Q 24 22 38 30"/>
      </g>`;
    case 'columns':
      return `<g stroke="${color}" stroke-width="1.3" fill="none">
        <line x1="8" y1="10" x2="40" y2="10"/><line x1="12" y1="10" x2="12" y2="30"/><line x1="18" y1="10" x2="18" y2="32"/>
        <line x1="24" y1="10" x2="24" y2="38"/><line x1="30" y1="10" x2="30" y2="32"/><line x1="36" y1="10" x2="36" y2="30"/>
      </g>`;
    case 'arch':
      return `<g stroke="${color}" stroke-width="1.4" fill="none">
        <path d="M 8 34 Q 24 6 40 34"/><path d="M 14 34 Q 24 14 34 34"/><circle cx="24" cy="14" r="3"/>
      </g>`;
    case 'waves':
      return `<g stroke="${color}" stroke-width="1.35" fill="none">
        <path d="M 6 14 Q 24 4 42 14"/><path d="M 6 22 Q 24 12 42 22"/><path d="M 6 30 Q 24 20 42 30"/>
      </g>`;
    case 'cross':
      return `<g stroke="${color}" stroke-width="1.5" fill="none">
        <line x1="24" y1="8" x2="24" y2="34"/><line x1="12" y1="21" x2="36" y2="21"/>
        <circle cx="24" cy="21" r="4"/>
      </g>`;
    case 'deco':
      return `<g stroke="${color}" stroke-width="1.4" fill="none">
        <path d="M 10 34 L 10 18 L 18 18 L 18 10 L 30 10 L 30 18 L 38 18 L 38 34"/>
        <line x1="24" y1="10" x2="24" y2="34"/>
      </g>`;
    case 'fan':
      return `<g stroke="${color}" stroke-width="1.3" fill="none">
        <path d="M 8 28 L 24 34 L 40 28"/><line x1="24" y1="34" x2="12" y2="12"/><line x1="24" y1="34" x2="18" y2="9"/>
        <line x1="24" y1="34" x2="24" y2="8"/><line x1="24" y1="34" x2="30" y2="9"/><line x1="24" y1="34" x2="36" y2="12"/>
      </g>`;
    case 'fleur':
      return `<g stroke="${color}" stroke-width="1.45" fill="none">
        <path d="M 24 8 C 19 16 19 24 24 32 C 29 24 29 16 24 8 Z"/>
        <path d="M 24 26 C 14 24 10 16 16 14 C 20 13 22 18 24 24"/>
        <path d="M 24 26 C 34 24 38 16 32 14 C 28 13 26 18 24 24"/>
      </g>`;
    default:
      return `<g stroke="${color}" stroke-width="1.4" fill="none">
        <path d="M 15 12 C 11 20 14 30 24 30 C 34 30 37 20 33 12"/><line x1="21" y1="12" x2="21" y2="29"/><line x1="27" y1="12" x2="27" y2="29"/>
      </g>`;
  }
}

export function getBookCoverArtworkSvg(composer: Composer): string {
  const { coverColor, accentColor, coverMotif } = composer.appearance;

  const motifMarkup = (() => {
    switch (coverMotif) {
      case 'organ':
        return `
          <!-- Ornate Baroque Pipe Organ inspired by 01_作曲家书架.png -->
          <g opacity="0.28" stroke="${accentColor}" fill="none" stroke-width="1.2">
            <path d="M 20 360 Q 170 250 320 330"/><path d="M 20 374 Q 170 264 320 344"/>
            <path d="M 20 388 Q 170 278 320 358"/><path d="M 20 402 Q 170 292 320 372"/>
            <ellipse cx="170" cy="275" rx="125" ry="118"/>
          </g>
          <g transform="translate(36, 178)">
            <!-- Outer pedestal -->
            <rect x="26" y="190" width="216" height="36" rx="4" fill="#9E7438" stroke="#F0D088" stroke-width="1.5"/>
            <rect x="44" y="176" width="180" height="16" fill="#C49A52" stroke="#F6DE9E" stroke-width="1.2"/>
            <!-- Pipe arrays -->
            ${Array.from({ length: 15 })
              .map((_, i) => {
                const x = 44 + i * 12;
                const dist = Math.abs(i - 7);
                const h = 132 - dist * 9;
                const y = 176 - h;
                return `<rect x="${x}" y="${y}" width="8" height="${h}" rx="3" fill="url(#goldPipe)" stroke="#6B4C1E" stroke-width="0.7"/>`;
              })
              .join('')}
            <!-- Ornate crown & towers -->
            <path d="M 36 176 L 36 86 Q 74 52 104 82 L 104 176" fill="none" stroke="#F2D186" stroke-width="2.2"/>
            <path d="M 232 176 L 232 86 Q 194 52 164 82 L 164 176" fill="none" stroke="#F2D186" stroke-width="2.2"/>
            <path d="M 102 88 Q 134 20 166 88" fill="#B88B44" stroke="#F7E1A4" stroke-width="2"/>
            <circle cx="134" cy="48" r="11" fill="#F2D186" stroke="#7A561E" stroke-width="1.5"/>
          </g>
          <!-- Flowing golden stave at bottom -->
          <g stroke="#E3BC6C" stroke-width="1.4" fill="none" opacity="0.82">
            <path d="M 0 434 Q 110 400 220 442 T 340 426"/>
            <path d="M 0 444 Q 110 410 220 452 T 340 436"/>
            <path d="M 0 454 Q 110 420 220 462 T 340 446"/>
            <path d="M 0 464 Q 110 430 220 472 T 340 456"/>
            <text x="48" y="458" font-family="Georgia, serif" font-size="38" fill="#F2CF7E">𝄞</text>
            <circle cx="122" cy="436" r="4.5" fill="#F2CF7E"/><line x1="126" y1="436" x2="126" y2="412" stroke="#F2CF7E" stroke-width="1.6"/>
            <circle cx="164" cy="444" r="4.5" fill="#F2CF7E"/><line x1="168" y1="444" x2="168" y2="420" stroke="#F2CF7E" stroke-width="1.6"/>
            <circle cx="218" cy="450" r="4.5" fill="#F2CF7E"/><line x1="222" y1="450" x2="222" y2="424" stroke="#F2CF7E" stroke-width="1.6"/>
          </g>
        `;
      case 'bird':
        return `
          <g stroke="${accentColor}" fill="none" stroke-width="1.5" opacity="0.78">
            <path d="M 40 310 Q 170 210 300 280"/>
            <path d="M 40 326 Q 170 226 300 296"/>
            <path d="M 40 342 Q 170 242 300 312"/>
            <path d="M 118 258 C 142 222 186 218 216 244 C 194 252 174 266 154 282 C 138 276 128 268 118 258 Z" fill="${accentColor}" fill-opacity="0.22"/>
            <circle cx="152" cy="246" r="3" fill="${accentColor}"/>
            <path d="M 186 226 L 236 186 M 176 238 L 246 212" stroke-width="1.2"/>
            <circle cx="170" cy="276" r="96" stroke-dasharray="4 6" opacity="0.5"/>
          </g>
        `;
      case 'waves':
        return `
          <g stroke="${accentColor}" fill="none" stroke-width="1.6" opacity="0.82">
            ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M 24 ${260 + i * 24} Q 100 ${228 + i * 22} 170 ${260 + i * 24} T 316 ${260 + i * 24}"/>`).join('')}
            <circle cx="170" cy="214" r="36" fill="${accentColor}" fill-opacity="0.18"/>
          </g>
        `;
      case 'moon':
        return `
          <g stroke="${accentColor}" fill="none" stroke-width="1.6" opacity="0.84">
            <path d="M 188 192 A 64 64 0 1 0 220 308 A 48 48 0 1 1 188 192 Z" fill="${accentColor}" fill-opacity="0.25"/>
            <circle cx="170" cy="260" r="102" stroke-dasharray="3 5" opacity="0.45"/>
            <path d="M 50 384 Q 170 346 290 384"/>
            <path d="M 50 398 Q 170 360 290 398"/>
          </g>
        `;
      default:
        return `
          <g stroke="${accentColor}" fill="none" stroke-width="1.6" opacity="0.8">
            <rect x="64" y="196" width="212" height="176" rx="106" stroke-width="1.8"/>
            <rect x="82" y="214" width="176" height="140" rx="88" stroke-dasharray="4 4" opacity="0.65"/>
            <path d="M 142 254 C 126 286 138 326 170 326 C 202 326 214 286 198 254" stroke-width="2.2"/>
            <line x1="158" y1="252" x2="158" y2="322"/><line x1="170" y1="248" x2="170" y2="324"/><line x1="182" y1="252" x2="182" y2="322"/>
            <path d="M 36 422 Q 170 392 304 422"/><path d="M 36 434 Q 170 404 304 434"/>
          </g>
        `;
    }
  })();

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 520" width="340" height="520">
  <defs>
    <linearGradient id="cloth" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${coverColor}" />
      <stop offset="55%" stop-color="${coverColor}" />
      <stop offset="100%" stop-color="#0B111C" />
    </linearGradient>
    <linearGradient id="goldPipe" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#9A7234"/>
      <stop offset="45%" stop-color="#F6DF9D"/>
      <stop offset="100%" stop-color="#8A6126"/>
    </linearGradient>
  </defs>
  <rect width="340" height="520" fill="url(#cloth)" />
  <!-- Subtle aged book spine crease & gilded edge -->
  <rect x="0" y="0" width="16" height="520" fill="rgba(0,0,0,0.28)" />
  <line x1="17" y1="0" x2="17" y2="520" stroke="rgba(255,235,190,0.18)" stroke-width="1.5" />
  <rect x="24" y="16" width="298" height="488" fill="none" stroke="${accentColor}" stroke-opacity="0.22" stroke-width="1" />
  ${motifMarkup}
  <!-- Bottom classical lyre colophon -->
  <g transform="translate(154, 466)" stroke="${accentColor}" stroke-width="1.6" fill="none">
    <path d="M 5 4 C 0 14 4 24 16 24 C 28 24 32 14 27 4"/>
    <line x1="12" y1="5" x2="12" y2="23"/><line x1="16" y1="4" x2="16" y2="24"/><line x1="20" y1="5" x2="20" y2="23"/>
    <line x1="9" y1="27" x2="23" y2="27"/>
  </g>
</svg>`.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function getComposerPortraitDataUri(composer: Composer): string {
  if (composer.avatarUrl) return composer.avatarUrl;
  if (composer.id === 'monteverdi') {
    return assetUrl('assets/design/portrait-monteverdi.jpg');
  }
  if (composer.id === 'ravel') {
    return assetUrl('assets/design/portrait-ravel.png');
  }
  const initials = composer.originalName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  // Lithograph-style monochrome portrait matching 02_五首曲目目录.png
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160">
  <defs>
    <radialGradient id="bg" cx="45%" cy="38%" r="65%">
      <stop offset="0%" stop-color="#8B8D90"/>
      <stop offset="100%" stop-color="#4A4C4F"/>
    </radialGradient>
  </defs>
  <rect width="160" height="160" fill="url(#bg)"/>
  <!-- Classical portrait silhouette -->
  <ellipse cx="80" cy="64" rx="28" ry="34" fill="#D4D4D2"/>
  <path d="M 54 52 C 56 30 104 28 106 54 C 96 42 64 42 54 52 Z" fill="#5D5F62"/>
  <path d="M 32 160 C 36 122 56 106 80 106 C 104 106 124 122 128 160 Z" fill="#2A2B2E"/>
  <path d="M 68 106 L 80 132 L 92 106 Z" fill="#ECECE9"/>
  <circle cx="70" cy="64" r="2.2" fill="#323437"/>
  <circle cx="90" cy="64" r="2.2" fill="#323437"/>
  <path d="M 74 78 Q 80 82 86 78" fill="none" stroke="#525457" stroke-width="1.6"/>
  <text x="80" y="149" text-anchor="middle" font-family="Georgia, serif" font-size="13" letter-spacing="2" fill="rgba(255,255,255,0.68)">${initials}</text>
</svg>`.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
