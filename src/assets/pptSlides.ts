export function getPptSlideDataUri(
  slideKey: string,
  title: string,
  subtitle: string,
  slideNumber: number,
  totalSlides: number,
): string {
  const palette: Record<string, { bg: string; accent: string; badge: string }> = {
    'mh1900-1': { bg: '#FBF6F0', accent: '#8B261D', badge: 'MUSIC HISTORY · 1900' },
    'mh1900-2': { bg: '#F7F2EB', accent: '#263E74', badge: 'FIN-DE-SIÈCLE PARIS & VIENNA' },
    'mh1900-3': { bg: '#FAF5EE', accent: '#5A4A3A', badge: 'KEY COMPOSERS' },
    'sonata-1': { bg: '#FCF8F2', accent: '#263E74', badge: 'SONATA FORM · ARCHITECTURE' },
    'sonata-2': { bg: '#F9F4EC', accent: '#8B261D', badge: 'EXPOSITION · HAYDN Hob. XVI:52' },
    'sonata-3': { bg: '#F8F5F0', accent: '#263E74', badge: 'EXPOSITION · MOZART K.333' },
    'sonata-4': { bg: '#FBF5EE', accent: '#6B2F23', badge: 'DEVELOPMENT · BEETHOVEN Op.2 No.1' },
    'oiseaux-s1': { bg: '#FBF7F2', accent: '#263E74', badge: 'RAVEL · OISEAUX TRISTES' },
    'oiseaux-s2': { bg: '#F8F3EC', accent: '#8B261D', badge: 'FOREGROUND vs BACKGROUND TEXTURE' },
    'oiseaux-s3': { bg: '#FAF6F0', accent: '#1E40AF', badge: 'METRIC DISPLACEMENT' },
  };
  const theme = palette[slideKey] ?? { bg: '#FBF7F2', accent: '#263E74', badge: 'SLOTH MUSIC LECTURE' };

  const visualDiagram = slideKey.startsWith('sonata')
    ? `
      <g transform="translate(56, 206)">
        <rect x="0" y="0" width="212" height="96" rx="6" fill="#E8EFFB" stroke="#263E74" stroke-width="1.5"/>
        <text x="106" y="34" text-anchor="middle" font-family="Georgia, serif" font-size="15" fill="#263E74" font-weight="600">Exposition 呈示部</text>
        <text x="106" y="58" text-anchor="middle" font-family="Georgia, serif" font-size="11" fill="#4A5568">Primary (I) → Bridge</text>
        <text x="106" y="76" text-anchor="middle" font-family="Georgia, serif" font-size="11" fill="#4A5568">Secondary (V / III)</text>

        <rect x="234" y="0" width="212" height="96" rx="6" fill="#F8ECE9" stroke="#8B261D" stroke-width="1.5"/>
        <text x="340" y="34" text-anchor="middle" font-family="Georgia, serif" font-size="15" fill="#8B261D" font-weight="600">Development 展开部</text>
        <text x="340" y="58" text-anchor="middle" font-family="Georgia, serif" font-size="11" fill="#4A5568">Fragmentation · Sequence</text>
        <text x="340" y="76" text-anchor="middle" font-family="Georgia, serif" font-size="11" fill="#4A5568">Retransition (V Pedal)</text>

        <rect x="468" y="0" width="212" height="96" rx="6" fill="#EEF4EC" stroke="#2D5A3D" stroke-width="1.5"/>
        <text x="574" y="34" text-anchor="middle" font-family="Georgia, serif" font-size="15" fill="#2D5A3D" font-weight="600">Recapitulation 再现部</text>
        <text x="574" y="58" text-anchor="middle" font-family="Georgia, serif" font-size="11" fill="#4A5568">Double Return in Tonic</text>
        <text x="574" y="76" text-anchor="middle" font-family="Georgia, serif" font-size="11" fill="#4A5568">Secondary Resolves to I</text>
      </g>
    `
    : slideKey.startsWith('oiseaux')
      ? `
      <g transform="translate(56, 202)">
        <rect x="0" y="0" width="680" height="114" rx="6" fill="#FFFFFF" stroke="#DFD6CE" stroke-width="1.2"/>
        ${[0, 1, 2, 3, 4].map((i) => `<line x1="28" y1="${34 + i * 10}" x2="652" y2="${34 + i * 10}" stroke="#6B645E" stroke-width="0.9"/>`).join('')}
        <ellipse cx="152" cy="54" rx="48" ry="18" fill="none" stroke="#1E40AF" stroke-width="2.2"/>
        <text x="212" y="42" font-family="Georgia, serif" font-style="italic" font-size="15" fill="#1E40AF">isolated bird-call (foreground)</text>
        <rect x="392" y="42" width="216" height="44" rx="6" fill="#8B261D" fill-opacity="0.1" stroke="#8B261D" stroke-dasharray="4 3"/>
        <text x="500" y="69" text-anchor="middle" font-family="Georgia, serif" font-size="14" fill="#8B261D">dense inner polyphony absorbs motif</text>
      </g>
    `
      : `
      <g transform="translate(56, 206)">
        <line x1="0" y1="54" x2="680" y2="54" stroke="#C9B9A8" stroke-width="2"/>
        ${[
          { x: 60, y: '1889', t: 'Exposition Universelle' },
          { x: 240, y: '1894', t: "Prélude à l'après-midi" },
          { x: 430, y: '1905', t: 'Ravel · Miroirs' },
          { x: 605, y: '1913', t: 'Le Sacre du printemps' },
        ]
          .map(
            (n) => `
          <circle cx="${n.x}" cy="54" r="7" fill="${theme.accent}"/>
          <text x="${n.x}" y="34" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="600" fill="#242E40">${n.y}</text>
          <text x="${n.x}" y="82" text-anchor="middle" font-family="Georgia, serif" font-size="12" fill="#5A524B">${n.t}</text>
        `,
          )
          .join('')}
      </g>
    `;

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
  <rect width="800" height="450" fill="${theme.bg}"/>
  <rect x="20" y="20" width="760" height="410" fill="none" stroke="#E4D9CE" stroke-width="1.2"/>
  <text x="56" y="66" font-family="Georgia, serif" font-size="12" letter-spacing="2.4" fill="${theme.accent}" font-weight="600">${theme.badge}</text>
  <line x1="56" y1="80" x2="744" y2="80" stroke="#E4D9CE" stroke-width="1"/>
  <text x="56" y="132" font-family="Georgia, 'Noto Serif SC', serif" font-size="30" fill="#1C1A18" font-weight="600">${title}</text>
  <text x="56" y="168" font-family="Georgia, 'Noto Serif SC', serif" font-size="16" fill="#5B534B">${subtitle}</text>
  ${visualDiagram}
  <text x="56" y="408" font-family="Georgia, serif" font-style="italic" font-size="13" fill="#7A7269">sloth music · Classroom Presentation Preview</text>
  <text x="744" y="408" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#5B534B">Slide ${slideNumber} / ${totalSlides}</text>
</svg>`.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function getComicPanelDataUri(panelKey: string, caption: string, index: number): string {
  const scenes: Record<string, { bg: string; art: string }> = {
    'haydn-1': {
      bg: '#FAF2E6',
      art: `
        <rect x="60" y="150" width="520" height="16" fill="#6D4B2F"/>
        ${[110, 190, 270, 350, 430, 510]
          .map(
            (x) => `
          <rect x="${x}" y="114" width="12" height="36" fill="#F2E2B8" stroke="#5A4632"/>
          <ellipse cx="${x + 6}" cy="105" rx="6" ry="11" fill="#F4A33B"/>
          <ellipse cx="${x + 6}" cy="107" rx="3" ry="6" fill="#FFF3C4"/>
        `,
          )
          .join('')}
        <text x="320" y="64" text-anchor="middle" font-family="Georgia, serif" font-size="18" fill="#2A241E">Esterháza Palace · Late Autumn 1772</text>
      `,
    },
    'haydn-2': {
      bg: '#F3ECE4',
      art: `
        <rect x="60" y="150" width="520" height="16" fill="#6D4B2F"/>
        ${[110, 190, 270, 350].map((x) => `<rect x="${x}" y="118" width="12" height="32" fill="#D9D1C5" stroke="#5A4632"/><path d="M ${x + 6} 114 Q ${x + 12} 96 ${x + 2} 84" fill="none" stroke="#8C8780" stroke-width="2"/>`).join('')}
        ${[430, 510].map((x) => `<rect x="${x}" y="114" width="12" height="36" fill="#F2E2B8" stroke="#5A4632"/><ellipse cx="${x + 6}" cy="105" rx="5" ry="10" fill="#F4A33B"/>`).join('')}
        <text x="320" y="62" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="17" fill="#263E74">"Adagio — one by one, the players blow out their candles…"</text>
      `,
    },
    'haydn-3': {
      bg: '#EFE7DD',
      art: `
        <circle cx="320" cy="110" r="46" fill="#F4C77B" fill-opacity="0.28"/>
        <rect x="314" y="116" width="12" height="40" fill="#F2E2B8" stroke="#5A4632"/>
        <ellipse cx="320" cy="107" rx="6" ry="11" fill="#F4A33B"/>
        <text x="320" y="54" text-anchor="middle" font-family="Georgia, serif" font-size="17" fill="#8B261D">Only two muted violins remain — Prince Nikolaus takes the hint!</text>
      `,
    },
  };
  const scene = scenes[panelKey] ?? scenes['haydn-1'];
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 230" width="640" height="230">
  <rect width="640" height="230" rx="8" fill="${scene.bg}" stroke="#D6C8B8" stroke-width="1.6"/>
  <rect x="14" y="14" width="32" height="24" rx="4" fill="#263E74"/>
  <text x="30" y="31" text-anchor="middle" font-family="Georgia, serif" font-size="13" fill="#FFF">${index}</text>
  ${scene.art}
  <text x="320" y="206" text-anchor="middle" font-family="Georgia, 'Noto Serif SC', serif" font-size="14" fill="#3B3530">${caption}</text>
</svg>`.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
