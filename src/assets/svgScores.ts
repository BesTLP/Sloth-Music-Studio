import { assetUrl } from './assetUrl';

export interface ScoreSheetRenderSpec {
  title: string;
  subtitle: string;
  composer: string;
  tempo: string;
  pageNumber: number;
  variant: 'oiseaux' | 'gretchen' | 'jeux' | 'menuet' | 'enharmonique' | 'spring' | 'generic';
}

function renderStaffLines(yTop: number, xStart = 66, xEnd = 538): string {
  let out = '';
  for (let i = 0; i < 5; i += 1) {
    const y = yTop + i * 7.5;
    out += `<line x1="${xStart}" y1="${y}" x2="${xEnd}" y2="${y}" stroke="#332F2B" stroke-width="0.9" />`;
  }
  return out;
}

function renderGrandStaff(
  yTop: number,
  barNumber: number,
  seed: number,
  options?: { vocal?: boolean; lyrics?: string[]; arpeggio?: boolean; staccato?: boolean },
): string {
  const trebleY = yTop;
  const bassY = yTop + 56;
  const xStart = 66;
  const xEnd = 538;
  let out = '';

  if (barNumber > 1) {
    out += `<text x="${xStart - 2}" y="${trebleY - 8}" font-family="Georgia, serif" font-size="11" font-style="italic" fill="#3B3530">${barNumber}</text>`;
  }

  // Brace & vertical system barlines
  out += `<line x1="${xStart}" y1="${trebleY}" x2="${xStart}" y2="${bassY + 30}" stroke="#231F1C" stroke-width="1.5" />`;
  out += `<path d="M ${xStart - 6} ${trebleY} C ${xStart - 16} ${trebleY + 22}, ${xStart - 16} ${trebleY + 38}, ${xStart - 22} ${trebleY + 43} C ${xStart - 16} ${trebleY + 48}, ${xStart - 16} ${bassY + 12}, ${xStart - 6} ${bassY + 30}" fill="none" stroke="#231F1C" stroke-width="1.35" />`;

  out += renderStaffLines(trebleY, xStart, xEnd);
  out += renderStaffLines(bassY, xStart, xEnd);

  // Stylized Treble & Bass clefs
  out += `<text x="${xStart + 5}" y="${trebleY + 27}" font-family="Georgia, serif" font-size="34" fill="#1F1C19">𝄞</text>`;
  out += `<text x="${xStart + 6}" y="${bassY + 24}" font-family="Georgia, serif" font-size="26" fill="#1F1C19">𝄢</text>`;

  // Measure bars
  const barXs = [xStart + 140, xStart + 258, xStart + 368, xEnd];
  for (const bx of barXs) {
    out += `<line x1="${bx}" y1="${trebleY}" x2="${bx}" y2="${bassY + 30}" stroke="#2A2622" stroke-width="1" />`;
  }

  // Notes per measure (deterministic musical engraving)
  const starts = [xStart + 42, xStart + 154, xStart + 272, xStart + 382];
  starts.forEach((mx, mIdx) => {
    const count = options?.arpeggio ? 6 : 4;
    const step = options?.arpeggio ? 16 : 23;
    const pts: Array<{ x: number; y: number }> = [];

    for (let n = 0; n < count; n += 1) {
      const nx = mx + n * step;
      const pitchOffset = ((seed * 7 + mIdx * 5 + n * 3) % 7) * 3.75;
      const ny = trebleY + 26 - pitchOffset;
      pts.push({ x: nx, y: ny });
      out += `<ellipse cx="${nx}" cy="${ny}" rx="4.2" ry="3.1" transform="rotate(-18 ${nx} ${ny})" fill="#1D1A17" />`;
      out += `<line x1="${nx + 3.8}" y1="${ny}" x2="${nx + 3.8}" y2="${ny - 22}" stroke="#1D1A17" stroke-width="1" />`;
      if (options?.staccato) {
        out += `<circle cx="${nx}" cy="${ny + 7}" r="1.2" fill="#1D1A17" />`;
      }
    }

    // Beam connecting note stems
    if (pts.length >= 2) {
      out += `<line x1="${pts[0].x + 3.8}" y1="${pts[0].y - 22}" x2="${pts[pts.length - 1].x + 3.8}" y2="${pts[pts.length - 1].y - 22}" stroke="#1D1A17" stroke-width="2.6" />`;
      if (options?.arpeggio) {
        out += `<line x1="${pts[0].x + 3.8}" y1="${pts[0].y - 17}" x2="${pts[pts.length - 1].x + 3.8}" y2="${pts[pts.length - 1].y - 17}" stroke="#1D1A17" stroke-width="2.2" />`;
      }
    }

    // Bass accompaniment whole/half notes
    const by = bassY + 12 + ((seed + mIdx * 2) % 4) * 4;
    out += `<ellipse cx="${mx + 14}" cy="${by}" rx="5" ry="3.4" fill="none" stroke="#1D1A17" stroke-width="1.4" />`;
    if (mIdx % 2 === 1) {
      out += `<ellipse cx="${mx + 56}" cy="${by - 6}" rx="4.2" ry="3.1" fill="#1D1A17" />`;
      out += `<line x1="${mx + 59.8}" y1="${by - 6}" x2="${mx + 59.8}" y2="${by - 26}" stroke="#1D1A17" stroke-width="1" />`;
    }

    // Optional vocal lyrics between staves
    if (options?.lyrics && options.lyrics[mIdx]) {
      out += `<text x="${mx}" y="${trebleY + 46}" font-family="Georgia, serif" font-size="11" fill="#2A2622">${options.lyrics[mIdx]}</text>`;
    }
  });

  return out;
}

function buildBlueAnnotation(variant: ScoreSheetRenderSpec['variant'], pageNumber: number): string {
  if (variant === 'oiseaux' && pageNumber === 1) {
    return `
      <!-- Handwritten blue ink annotations matching 02/03 design mockups -->
      <ellipse cx="176" cy="238" rx="44" ry="18" fill="none" stroke="#1E40AF" stroke-width="2.1" transform="rotate(-5 176 238)" />
      <path d="M 220 228 Q 238 214 252 204" fill="none" stroke="#1E40AF" stroke-width="1.8" />
      <path d="M 226 220 L 219 229 L 229 228" fill="none" stroke="#1E40AF" stroke-width="1.7" />
      <text x="257" y="206" font-family="'Segoe Script', 'Comic Sans MS', Georgia, cursive" font-style="italic" font-size="17" fill="#1E40AF">bird call</text>

      <ellipse cx="352" cy="368" rx="28" ry="15" fill="none" stroke="#1E40AF" stroke-width="2" transform="rotate(-4 352 368)" />
      <path d="M 378 358 Q 392 346 404 338" fill="none" stroke="#1E40AF" stroke-width="1.7" />
      <path d="M 384 351 L 377 359 L 386 359" fill="none" stroke="#1E40AF" stroke-width="1.6" />
      <text x="408" y="340" font-family="'Segoe Script', 'Comic Sans MS', Georgia, cursive" font-style="italic" font-size="16" fill="#1E40AF">echo</text>

      <text x="112" y="276" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="14" fill="#1D1A17">p</text>
      <text x="112" y="406" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="13" fill="#1D1A17">pp</text>
      <text x="116" y="534" font-family="Georgia, serif" font-style="italic" font-size="12" fill="#1D1A17">poco cresc.</text>
      <text x="114" y="662" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="13" fill="#1D1A17">mf</text>
    `;
  }

  if (variant === 'gretchen' && pageNumber === 1) {
    return `
      <!-- Handwritten blue ink annotations matching 04 design mockup -->
      <text x="20" y="232" font-family="Georgia, serif" font-size="10.5" fill="#2A2622">Singstimme</text>
      <text x="26" y="302" font-family="Georgia, serif" font-size="10.5" fill="#2A2622">Klavier</text>
      <ellipse cx="164" cy="285" rx="46" ry="17" fill="none" stroke="#1E40AF" stroke-width="2.1" transform="rotate(-9 164 285)" />
      <path d="M 207 271 Q 222 261 232 254" fill="none" stroke="#1E40AF" stroke-width="1.8" />
      <path d="M 213 264 L 206 272 L 216 272" fill="none" stroke="#1E40AF" stroke-width="1.6" />
      <text x="236" y="256" font-family="'Segoe Script', Georgia, cursive" font-style="italic" font-size="16" fill="#1E40AF">16th</text>
      <text x="454" y="528" font-family="'Segoe Script', Georgia, cursive" font-style="italic" font-size="16" fill="#1E40AF">rit.</text>
    `;
  }

  if (variant === 'spring') {
    return `
      <path d="M 105 215 L 105 205 L 330 205 L 330 215" fill="none" stroke="#1E40AF" stroke-width="1.8" />
      <text x="165" y="198" font-family="'Segoe Script', Georgia, cursive" font-style="italic" font-size="15" fill="#1E40AF">Ritornello I (E major)</text>
      <path d="M 105 470 L 105 460 L 298 460 L 298 470" fill="none" stroke="#8B261D" stroke-width="1.8" />
      <text x="140" y="453" font-family="'Segoe Script', Georgia, cursive" font-style="italic" font-size="14" fill="#8B261D">Solo Episode · birdsong trills</text>
    `;
  }

  if (variant === 'enharmonique') {
    return `
      <ellipse cx="290" cy="364" rx="52" ry="19" fill="none" stroke="#1E40AF" stroke-width="2" />
      <text x="352" y="362" font-family="'Segoe Script', Georgia, cursive" font-style="italic" font-size="15" fill="#1E40AF">enharmonic pivot (G# = Ab)</text>
    `;
  }

  if (variant === 'menuet') {
    return `
      <rect x="114" y="216" width="132" height="44" rx="8" fill="none" stroke="#1E40AF" stroke-width="1.8" stroke-dasharray="5 3" />
      <text x="256" y="236" font-family="'Segoe Script', Georgia, cursive" font-style="italic" font-size="15" fill="#1E40AF">Page ${pageNumber} · modal cadence</text>
    `;
  }

  return `
    <ellipse cx="242" cy="240" rx="42" ry="16" fill="none" stroke="#1E40AF" stroke-width="1.9" />
    <text x="294" y="238" font-family="'Segoe Script', Georgia, cursive" font-style="italic" font-size="15" fill="#1E40AF">p.${pageNumber} · motif note</text>
  `;
}

export function generateScoreSvgDataUri(spec: ScoreSheetRenderSpec): string {
  const isGretchen = spec.variant === 'gretchen';
  const isArp = spec.variant === 'gretchen' || spec.variant === 'jeux';
  const lyricsBySystem = isGretchen
    ? [
        ['Mei-ne Ruh', 'ist hin,', 'mein Herz', 'ist schwer,'],
        ['Ich fin-de', 'sie nim-mer', 'und nim-', 'mer-mehr.'],
        ['Wo ich ihn', 'nicht hab,', 'ist mir das', 'Le-ben ein Grab,'],
        ['die gan-ze', 'Welt ist', 'mir ver-', 'haßt.'],
      ]
    : [];

  const systems = isGretchen ? [224, 360, 496, 632] : [228, 354, 480, 606, 732];
  const systemMarkup = systems
    .map((y, idx) =>
      renderGrandStaff(y, idx === 0 ? (spec.pageNumber - 1) * 16 + 1 : (spec.pageNumber - 1) * 16 + idx * 4 + 1, spec.pageNumber * 11 + idx * 3 + spec.title.length, {
        arpeggio: isArp,
        lyrics: lyricsBySystem[idx],
        staccato: spec.variant === 'menuet' || spec.variant === 'spring',
      }),
    )
    .join('\n');

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 860" width="600" height="860">
  <defs>
    <linearGradient id="paper" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FDFBF7" />
      <stop offset="100%" stop-color="#F7F1E8" />
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="600" height="860" fill="url(#paper)" />
  <rect x="14" y="14" width="572" height="832" fill="none" stroke="#EAE1D7" stroke-width="1" />

  ${
    spec.pageNumber === 1
      ? `
    <text x="300" y="92" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="40" fill="#181512">${spec.title}</text>
    <text x="300" y="124" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="16" fill="#4C453E">${spec.subtitle}</text>
    <text x="536" y="152" text-anchor="end" font-family="Georgia, serif" font-size="16" fill="#231E1A">${spec.composer}</text>
    <text x="72" y="190" font-family="Georgia, serif" font-weight="600" font-size="14" fill="#231E1A">${spec.tempo}</text>
  `
      : `
    <text x="300" y="84" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="22" fill="#3B3530">${spec.title} — p. ${spec.pageNumber}</text>
    <text x="536" y="84" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#6B645E">${spec.composer}</text>
  `
  }

  ${systemMarkup}
  ${buildBlueAnnotation(spec.variant, spec.pageNumber)}

  <text x="300" y="838" text-anchor="middle" font-family="Georgia, serif" font-weight="600" font-size="15" fill="#231E1A">${spec.pageNumber}</text>
</svg>`.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const SCORE_CATALOG: Record<string, ScoreSheetRenderSpec> = {
  'oiseaux-p1': { title: 'Oiseaux tristes', subtitle: 'Miroirs · II', composer: 'Maurice Ravel', tempo: 'Très lent et triste  ♩=46', pageNumber: 1, variant: 'oiseaux' },
  'oiseaux-p2': { title: 'Oiseaux tristes', subtitle: 'Miroirs · II', composer: 'Maurice Ravel', tempo: 'Un peu plus lent', pageNumber: 2, variant: 'oiseaux' },
  'oiseaux-p3': { title: 'Oiseaux tristes', subtitle: 'Miroirs · II', composer: 'Maurice Ravel', tempo: 'Très calme · ppp', pageNumber: 3, variant: 'oiseaux' },
  'jeux-p1': { title: "Jeux d'eau", subtitle: 'M. 30', composer: 'Maurice Ravel', tempo: 'Très doux  ♩=144', pageNumber: 1, variant: 'jeux' },
  'jeux-p2': { title: "Jeux d'eau", subtitle: 'M. 30', composer: 'Maurice Ravel', tempo: 'Rapide et léger', pageNumber: 2, variant: 'jeux' },
  'menuet-p1': { title: 'Menuet', subtitle: 'Le Tombeau de Couperin · V', composer: 'Maurice Ravel', tempo: 'Allegro moderato  ♩=92', pageNumber: 1, variant: 'menuet' },
  'menuet-p2': { title: 'Menuet', subtitle: 'Le Tombeau de Couperin · V', composer: 'Maurice Ravel', tempo: 'Musette', pageNumber: 2, variant: 'menuet' },
  'menuet-p3': { title: 'Menuet', subtitle: 'Le Tombeau de Couperin · V', composer: 'Maurice Ravel', tempo: 'Tempo I', pageNumber: 3, variant: 'menuet' },
  'menuet-p4': { title: 'Menuet', subtitle: 'Le Tombeau de Couperin · V', composer: 'Maurice Ravel', tempo: 'Coda · délicat', pageNumber: 4, variant: 'menuet' },
  'menuet-p5': { title: 'Menuet', subtitle: 'Le Tombeau de Couperin · V', composer: 'Maurice Ravel', tempo: 'Morendo', pageNumber: 5, variant: 'menuet' },
  'gretchen-p1': { title: 'Gretchen am Spinnrade', subtitle: 'D 118 · Text by Goethe', composer: 'Franz Schubert', tempo: 'Nicht zu geschwind', pageNumber: 1, variant: 'gretchen' },
  'gretchen-p2': { title: 'Gretchen am Spinnrade', subtitle: 'D 118 · Text by Goethe', composer: 'Franz Schubert', tempo: 'Etwas geschwinder', pageNumber: 2, variant: 'gretchen' },
  'gretchen-p3': { title: 'Gretchen am Spinnrade', subtitle: 'D 118 · Text by Goethe', composer: 'Franz Schubert', tempo: 'Und ach, sein Kuß!', pageNumber: 3, variant: 'gretchen' },
  'enharmonique-p1': { title: "L'Enharmonique", subtitle: 'Nouvelles Suites · RCT 5', composer: 'Jean-Philippe Rameau', tempo: 'Gracieusement', pageNumber: 1, variant: 'enharmonique' },
  'spring-p1': { title: 'La Primavera', subtitle: 'Op. 8 No. 1 · I. Allegro', composer: 'Antonio Vivaldi', tempo: 'Allegro · Ritornello I', pageNumber: 1, variant: 'spring' },
  'spring-p2': { title: 'La Primavera', subtitle: 'Op. 8 No. 1 · I. Allegro', composer: 'Antonio Vivaldi', tempo: 'Episode II · Murmuring Streams', pageNumber: 2, variant: 'spring' },
  'spring-p3': { title: 'La Primavera', subtitle: 'Op. 8 No. 1 · I. Allegro', composer: 'Antonio Vivaldi', tempo: 'Ritornello V · E Major', pageNumber: 3, variant: 'spring' },
  'bach-wtc-p1': { title: 'Fugue in C Minor', subtitle: 'WTC Book I · BWV 847', composer: 'Johann Sebastian Bach', tempo: 'Allegretto moderato', pageNumber: 1, variant: 'generic' },
  'bach-wtc-p2': { title: 'Fugue in C Minor', subtitle: 'WTC Book I · BWV 847', composer: 'Johann Sebastian Bach', tempo: 'Stretto & Pedal', pageNumber: 2, variant: 'generic' },
  'generic-p1': { title: 'Score Excerpt', subtitle: 'Annotated Edition', composer: 'sloth music', tempo: 'Moderato', pageNumber: 1, variant: 'generic' },
};

const DESIGN_EXACT_SCORE_IMAGES: Record<string, string> = {
  'monteverdi-lamento-p1': 'assets/scores/monteverdi-lamento/page-1.jpg',
  'monteverdi-lamento-p2': 'assets/scores/monteverdi-lamento/page-2.jpg',
  'monteverdi-lamento-p3': 'assets/scores/monteverdi-lamento/page-3.jpg',
  'monteverdi-lamento-p4': 'assets/scores/monteverdi-lamento/page-4.jpg',
  'monteverdi-lamento-p5': 'assets/scores/monteverdi-lamento/page-5.jpg',
  'monteverdi-lamento-p6': 'assets/scores/monteverdi-lamento/page-6.jpg',
  'oiseaux-p1': 'assets/design/score-oiseaux-p1.png',
  'gretchen-p1': 'assets/design/score-gretchen-p1.png',
};

const cache = new Map<string, string>();

export function getScorePageDataUri(svgKey: string, fallbackTitle?: string, fallbackComposer?: string, pageNumber = 1): string {
  if (DESIGN_EXACT_SCORE_IMAGES[svgKey]) {
    return assetUrl(DESIGN_EXACT_SCORE_IMAGES[svgKey]);
  }
  const cacheKey = `${svgKey}|${fallbackTitle ?? ''}|${pageNumber}`;
  const hit = cache.get(cacheKey);
  if (hit) return hit;

  const spec: ScoreSheetRenderSpec = SCORE_CATALOG[svgKey] ?? {
    title: fallbackTitle || 'Annotated Score',
    subtitle: 'sloth music archive',
    composer: fallbackComposer || '',
    tempo: 'Moderato',
    pageNumber,
    variant: 'generic',
  };
  const uri = generateScoreSvgDataUri(spec);
  cache.set(cacheKey, uri);
  return uri;
}
