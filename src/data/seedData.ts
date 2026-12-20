import type { AppDataSnapshot, EraMeta } from './types';

export const ALL_ERAS_META: EraMeta = {
  id: 'all',
  zh: '全部时期',
  en: 'ALL ERAS',
  startYear: 1560,
  endYear: 1940,
  ticks: [1560, 1650, 1750, 1850, 1940],
};

export const ERA_METAS: readonly EraMeta[] = [
  { id: 'baroque', zh: '巴洛克', en: 'BAROQUE', startYear: 1560, endYear: 1750, ticks: [1560, 1650, 1750] },
  { id: 'classical', zh: '古典时期', en: 'CLASSICAL', startYear: 1730, endYear: 1830, ticks: [1730, 1780, 1830] },
  { id: 'romantic', zh: '浪漫主义', en: 'ROMANTIC', startYear: 1790, endYear: 1900, ticks: [1790, 1845, 1900] },
  {
    id: 'impressionist',
    zh: '印象与近代',
    en: 'MODERN & IMPRESSIONIST',
    startYear: 1855,
    endYear: 1950,
    ticks: [1855, 1900, 1950],
  },
] as const;

export const PERIOD_FILTER_METAS: readonly EraMeta[] = [ALL_ERAS_META, ...ERA_METAS] as const;

export const SEED_DATA: AppDataSnapshot = {
  version: '0.9.0',
  composers: [
    // === BAROQUE (10 books strictly sorted chronologically by birthYear: 1567 → 1685!) ===
    {
      id: 'monteverdi',
      originalName: 'Claudio Monteverdi',
      chineseName: '蒙特威尔第',
      sortSurname: 'Monteverdi',
      birthYear: 1567,
      deathYear: 1643,
      era: 'baroque',
      avatarFocusX: 50,
      avatarFocusY: 32,
      appearance: {
        coverColor: '#5E1E24',
        spineColor: '#6A2229',
        accentColor: '#E8C57B',
        hideOverlayText: true,
        spineOrnament: 'cross',
        coverMotif: 'lyre',
      },
      published: true,
    },
    {
      id: 'corelli',
      originalName: 'Arcangelo Corelli',
      chineseName: '科雷利',
      sortSurname: 'Corelli',
      birthYear: 1653,
      deathYear: 1713,
      era: 'baroque',
      appearance: {
        coverColor: '#762521',
        spineColor: '#812924',
        accentColor: '#E6BE73',
        spineOrnament: 'cross',
        coverMotif: 'violin',
      },
      published: true,
    },
    {
      id: 'purcell',
      originalName: 'Henry Purcell',
      chineseName: '珀塞尔',
      sortSurname: 'Purcell',
      birthYear: 1659,
      deathYear: 1695,
      era: 'baroque',
      appearance: {
        coverColor: '#262322',
        spineColor: '#302B29',
        accentColor: '#DDB66C',
        spineOrnament: 'deco',
        coverMotif: 'lyre',
      },
      published: true,
    },
    {
      id: 'couperin',
      originalName: 'François Couperin',
      chineseName: '库普兰',
      sortSurname: 'Couperin',
      birthYear: 1668,
      deathYear: 1733,
      era: 'baroque',
      appearance: {
        coverColor: '#1C3958',
        spineColor: '#224468',
        accentColor: '#E4C076',
        spineOrnament: 'waves',
        coverMotif: 'keyboard',
      },
      published: true,
    },
    {
      id: 'vivaldi',
      originalName: 'Antonio Vivaldi',
      chineseName: '维瓦尔第',
      sortSurname: 'Vivaldi',
      birthYear: 1678,
      deathYear: 1741,
      era: 'baroque',
      appearance: {
        coverColor: '#8A3321',
        spineColor: '#963A26',
        accentColor: '#E8C57B',
        spineOrnament: 'columns',
        coverMotif: 'violin',
      },
      published: true,
    },
    {
      id: 'telemann',
      originalName: 'Georg Philipp Telemann',
      chineseName: '泰勒曼',
      sortSurname: 'Telemann',
      birthYear: 1681,
      deathYear: 1767,
      era: 'baroque',
      appearance: {
        coverColor: '#4E3422',
        spineColor: '#5B3D28',
        accentColor: '#E3B96D',
        spineOrnament: 'fleur',
        coverMotif: 'manuscript',
      },
      published: true,
    },
    {
      id: 'rameau',
      originalName: 'Jean-Philippe Rameau',
      chineseName: '拉莫',
      sortSurname: 'Rameau',
      birthYear: 1683,
      deathYear: 1764,
      era: 'baroque',
      appearance: {
        coverColor: '#B87814',
        spineColor: '#C88416',
        accentColor: '#F9E1A2',
        spineOrnament: 'arch',
        coverMotif: 'keyboard',
      },
      published: true,
    },
    {
      id: 'handel',
      originalName: 'George Frideric Handel',
      chineseName: '亨德尔',
      sortSurname: 'Handel',
      birthYear: 1685,
      deathYear: 1759,
      era: 'baroque',
      appearance: {
        coverColor: '#48523A',
        spineColor: '#555F45',
        accentColor: '#E2C379',
        spineOrnament: 'sunburst',
        coverMotif: 'lyre',
      },
      published: true,
    },
    {
      id: 'bach',
      originalName: 'Johann Sebastian Bach',
      chineseName: '巴赫',
      sortSurname: 'Bach',
      birthYear: 1685,
      deathYear: 1750,
      era: 'baroque',
      appearance: {
        coverColor: '#16273E',
        spineColor: '#1A2D46',
        accentColor: '#E5BD6E',
        spineOrnament: 'lyre',
        coverMotif: 'organ',
      },
      published: true,
    },
    {
      id: 'scarlatti',
      originalName: 'Domenico Scarlatti',
      chineseName: '斯卡拉蒂',
      sortSurname: 'Scarlatti',
      birthYear: 1685,
      deathYear: 1757,
      era: 'baroque',
      appearance: {
        coverColor: '#4A573B',
        spineColor: '#566545',
        accentColor: '#E4C27A',
        spineOrnament: 'fan',
        coverMotif: 'keyboard',
      },
      published: true,
    },

    // === CLASSICAL ===
    {
      id: 'haydn',
      originalName: 'Joseph Haydn',
      chineseName: '海顿',
      sortSurname: 'Haydn',
      birthYear: 1732,
      deathYear: 1809,
      era: 'classical',
      appearance: {
        coverColor: '#7C3828',
        spineColor: '#8B412F',
        accentColor: '#EBC884',
        spineOrnament: 'sunburst',
        coverMotif: 'lyre',
      },
      published: true,
    },
    {
      id: 'mozart',
      originalName: 'Wolfgang Amadeus Mozart',
      chineseName: '莫扎特',
      sortSurname: 'Mozart',
      birthYear: 1756,
      deathYear: 1791,
      era: 'classical',
      appearance: {
        coverColor: '#1E3A5C',
        spineColor: '#254670',
        accentColor: '#F0CF86',
        spineOrnament: 'fleur',
        coverMotif: 'keyboard',
      },
      published: true,
    },
    {
      id: 'beethoven',
      originalName: 'Ludwig van Beethoven',
      chineseName: '贝多芬',
      sortSurname: 'Beethoven',
      birthYear: 1770,
      deathYear: 1827,
      era: 'classical',
      appearance: {
        coverColor: '#2B292B',
        spineColor: '#363336',
        accentColor: '#DFB96D',
        spineOrnament: 'columns',
        coverMotif: 'manuscript',
      },
      published: true,
    },

    // === ROMANTIC ===
    {
      id: 'schubert',
      originalName: 'Franz Schubert',
      chineseName: '舒伯特',
      sortSurname: 'Schubert',
      birthYear: 1797,
      deathYear: 1828,
      era: 'romantic',
      appearance: {
        coverColor: '#5D2F3A',
        spineColor: '#6E3845',
        accentColor: '#E9C583',
        spineOrnament: 'arch',
        coverMotif: 'moon',
      },
      published: true,
    },
    {
      id: 'chopin',
      originalName: 'Frédéric Chopin',
      chineseName: '肖邦',
      sortSurname: 'Chopin',
      birthYear: 1810,
      deathYear: 1849,
      era: 'romantic',
      appearance: {
        coverColor: '#223B45',
        spineColor: '#2A4854',
        accentColor: '#E3C37D',
        spineOrnament: 'fan',
        coverMotif: 'moon',
      },
      published: true,
    },

    // === IMPRESSIONIST & MODERN ===
    {
      id: 'debussy',
      originalName: 'Claude Debussy',
      chineseName: '德彪西',
      sortSurname: 'Debussy',
      birthYear: 1862,
      deathYear: 1918,
      era: 'impressionist',
      appearance: {
        coverColor: '#2C5252',
        spineColor: '#356161',
        accentColor: '#E6CA86',
        spineOrnament: 'waves',
        coverMotif: 'waves',
      },
      published: true,
    },
    {
      id: 'ravel',
      originalName: 'Maurice Ravel',
      chineseName: '拉威尔',
      sortSurname: 'Ravel',
      birthYear: 1875,
      deathYear: 1937,
      era: 'impressionist',
      appearance: {
        coverColor: '#1E3354',
        spineColor: '#263E74',
        accentColor: '#E8C57B',
        spineOrnament: 'waves',
        coverMotif: 'bird',
      },
      published: true,
    },
  ],

  // === REAL CURATED WORKS ONLY (All AI-generated demo works removed!) ===
  works: [
    {
      id: 'monteverdi-lamento-della-ninfa',
      composerId: 'monteverdi',
      originalTitle: 'Lamento della ninfa',
      chineseTitle: '仙女的哀歌',
      subtitle: 'Book VIII · 1638',
      catalogueNumber: 'SV 163 · 1638',
      genreZh: '牧歌',
      genreEn: 'MADRIGAL',
      genrePinyin: 'muge',
      orderInGenre: 1,
      isArtSong: true,
      analysisTopics: [
        '协奏式牧歌',
        '固定低音',
        '歌词描绘',
        '第二实践',
        '连续延留音',
        'Concertato Madrigal',
        'Basso Ostinato',
        'Text Painting',
        'Seconda Pratica',
      ],
      fileLanguage: 'bilingual',
      published: true,
      hasAnalysis: true,
      background: {
        zh: '克劳迪奥·蒙特威尔第（Claudio Monteverdi，1567–1643）是文艺复兴晚期至巴洛克早期的重要意大利作曲家，提倡第二实践（Seconda Pratica），强调音乐应服务于歌词及情感表达。\n\n《仙女的哀歌》收录于1638年出版的第八册牧歌集《战争与爱情牧歌》（Madrigali guerrieri et amorosi），歌词由 Ottavio Rinuccini 创作，描绘了一位被恋人抛弃的仙女在清晨独自徘徊、哀叹爱情的情景。',
        en: 'Claudio Monteverdi (1567–1643) was a pivotal Italian composer bridging the late Renaissance and early Baroque. Championing the Seconda Pratica, he insisted that music must serve the text and emotional expression.\n\nLamento della ninfa appeared in his Eighth Book of Madrigals, Madrigali guerrieri et amorosi (Venice, 1638), setting a poem by Ottavio Rinuccini depicting a forsaken nymph wandering alone at dawn, lamenting her lost love.',
      },
      formIntro: {
        zh: '采用三部分戏剧性结构（Three-part Dramatic Structure）。',
        en: 'Structured in a Three-part Dramatic Structure.',
      },
      formTableEnabled: true,
      formRows: [
        {
          section: 'Prima parte',
          measures: '1–15',
          listeningCue: {
            zh: '男声三重唱，叙述故事背景',
            en: 'Male trio narrating the setting and background',
          },
        },
        {
          section: 'Seconda parte',
          measures: '1–69',
          listeningCue: {
            zh: '女高音哀歌、男声评论及固定低音',
            en: 'Soprano lament, male commentary, and basso ostinato',
          },
        },
        {
          section: 'Terza parte',
          measures: '1–6',
          listeningCue: {
            zh: '男声三重唱，总结故事',
            en: 'Male trio closing and summarizing the drama',
          },
        },
      ],
      blocks: [
        {
          id: 'blk-mont-1',
          type: 'heading_text',
          headingZh: '1. Concertato Madrigal（协奏式牧歌）',
          headingEn: 'Concertato Madrigal',
          paragraphsZh: [
            '兴起于16世纪末至17世纪初的一种牧歌体裁，结合独唱、重唱及器乐伴奏，通过不同声部组合、音色及织体之间的对比与对话，增强音乐的戏剧性，通常包含通奏低音（Basso Continuo）。',
            '本曲由女高音扮演仙女，男声三重唱承担叙述与评论的功能，反复以「Miserella」（可怜的姑娘）回应仙女的哀诉。Monteverdi 特别要求中段男声跟随仙女的情感节奏（al tempo dell\'affetto dell\'animo），体现早期巴洛克对情感表达的重视。',
          ],
          paragraphsEn: [
            'Emerging in the late 16th and early 17th centuries, the concertato madrigal combines solo voice, vocal ensemble, and instrumental accompaniment—typically with basso continuo—heightening dramatic contrast through dialogue among timbres and textures.',
            'Here the solo soprano embodies the nymph while the male trio acts as narrator and chorus, repeatedly responding “Miserella” (poor girl) to her weeping. Monteverdi explicitly instructs the trio in the central lament to follow the nymph’s emotional pulse (al tempo dell’affetto dell’animo), epitomizing early Baroque expressive aesthetics.',
          ],
          linkedTermIds: ['term-concertato-madrigal', 'term-seconda-pratica'],
        },
        {
          id: 'blk-mont-2',
          type: 'heading_text',
          headingZh: '2. Basso Ostinato（固定低音）',
          headingEn: 'Basso Ostinato',
          paragraphsZh: [
            '第二部分以 A–G–F–E 构成自然音下行四音列（Descending Diatonic Tetrachord），每两小节循环一次。音乐学家 Ellen Rosand 将这一音乐惯例称为「Emblem of Lament」（哀歌的象征）。规律重复的低音与自由发展的声乐旋律形成对比，暗示仙女难以摆脱的情感循环。',
          ],
          paragraphsEn: [
            'The Seconda parte is anchored by a descending diatonic tetrachord (A–G–F–E) cycling every two measures—what musicologist Ellen Rosand famously termed the “Emblem of Lament.” The inexorable repetition of the bass contrasts with the free, impassioned vocal line, evoking the nymph’s inescapable emotional cycle.',
          ],
          linkedTermIds: ['term-basso-ostinato'],
        },
        {
          id: 'blk-mont-3',
          type: 'heading_text',
          headingZh: '3. Text Painting（歌词描绘）',
          headingEn: 'Text Painting',
          paragraphsZh: [
            '第一部分 mm.9–12，通过模仿复调（Imitative Polyphony）描绘仙女四处徘徊（or qua, or là）的情景。',
            '第二部分 mm.35–38，在「Perché di lui mi struggo」（为何我为他如此痛苦）处运用连续延留音（Chain of Suspensions），由4–3逐渐转向7–6，使不协和音不断解决又重新产生，强化仙女内心的痛苦与挣扎，体现 Seconda Pratica 的美学理念。',
          ],
          paragraphsEn: [
            'In Prima parte (mm. 9–12), imitative polyphony vividly depicts the nymph wandering hither and thither (“or qua, or là”).',
            'In Seconda parte (mm. 35–38), on “Perché di lui mi struggo” (Why am I destroying myself because of him), a chain of suspensions intensifies from 4–3 to 7–6, continuously resolving and regenerating dissonance to heighten inner anguish in the spirit of the Seconda Pratica.',
          ],
          linkedTermIds: ['term-text-painting', 'term-chain-of-suspensions'],
        },
        {
          id: 'blk-mont-quote',
          type: 'quote',
          quoteZh:
            '“仙女哀歌之外的三声部独立记谱，依手拍节拍演唱；中段以柔声同情仙女的三声部合排为总谱，使之追随仙女的哭泣——她当依心灵情感的节奏（al tempo dell’affetto dell’animo），而非手打的拍子歌唱。”',
          quoteEn:
            '“The three parts that sing outside the weeping of the nymph are separately placed, because they sing in the tempo of the hand; the other three parts, commiserating in a weak voice, are placed in score so that they follow her weeping, which goes using the tempo of the soul’s affect, and not that of the hand.”',
          source: 'Claudio Monteverdi, Preface to Lamento della ninfa (Venice, 1638 · Score p. 6)',
        },
        {
          id: 'blk-mont-lyrics',
          type: 'lyrics',
          headingZh: '意大利语原文与对译',
          headingEn: 'Italian Text & Translation (Ottavio Rinuccini)',
          originalLang: 'Italian',
          stanzas: [
            {
              id: 'mont-st-1',
              lines: [
                {
                  original: 'Prima parte — Non avea Febo ancora recato al mondo il dì,',
                  zh: '第一部分 — 太阳神福玻斯尚未把白昼带到人间，',
                  en: 'Prima parte — The god Phoebus had still to light the great fires of the dawn,',
                },
                {
                  original: 'ch’una donzella fuora del proprio albergo uscì.',
                  zh: '一位少女便独自走出了自己的居所。',
                  en: 'when the nymph left her dwelling.',
                },
                {
                  original: 'Sì calpestando fiori, errava or qua, or là,',
                  zh: '她踏过花丛，在此处、彼处四下徘徊，',
                  en: 'Hither and thither she went, stumbling through flowers,',
                },
                {
                  original: 'i suoi perduti amori così piangendo va.',
                  zh: '一路哭泣着哀悼她逝去的爱恋。',
                  en: 'grieving the love she had lost.',
                },
              ],
            },
            {
              id: 'mont-st-2',
              lines: [
                {
                  original: 'Seconda parte — Amor, dicea, il ciel mirando il piè fermò:',
                  zh: '第二部分 — “爱神啊，”她停下脚步仰望苍穹说道：',
                  en: 'Seconda parte — “Hear me, O Love,” she begged the heavens, rooted to the spot:',
                },
                {
                  original: 'dove, dov’è la fé che ’l traditor giurò?',
                  zh: '那背叛者起誓过的忠诚，究竟在何方？',
                  en: '“What happened to that traitor’s vow, ‘Togetherness and trust’?”',
                },
                {
                  original: 'Miserella, ah più no, tanto gel soffrir non può.',
                  zh: '（男声）可怜的姑娘啊，再也不能承受如此彻骨的冰寒。',
                  en: '(Male trio) Poor girl, ah no more, she cannot bear such icy grief.',
                },
                {
                  original: 'Perché di lui mi struggo, tutt’orgoglioso sta,',
                  zh: '为何我为他如此痛苦憔悴，他却依旧满怀傲慢，',
                  en: 'I am destroying myself because of him, and the worse it is, the prouder he stands,',
                },
                {
                  original: 'che sì, che sì se ’l fuggo ancor mi pregherà?',
                  zh: '若是逃离了他，他可还会回头哀求我？',
                  en: 'if I were to flee from him, perhaps then he might come begging?',
                },
              ],
              commentaryZh: [
                '对照第 4 页标注谱 mm.35–38：「Perché di lui mi struggo」处以绿色方框标出 4–3 转向 7–6 的连续延留音（Chain of Suspensions），粉色标记男声部不断插入的「Miserella」。',
              ],
              commentaryEn: [
                'See Score p. 4 (mm. 35–38): green box highlights the 4–3 to 7–6 chain of suspensions on “Perché di lui mi struggo,” interwoven with the pink-highlighted male “Miserella” interjections.',
              ],
            },
            {
              id: 'mont-st-3',
              lines: [
                {
                  original: 'Terza parte — Sì tra sdegnosi pianti spargea le voci al ciel;',
                  zh: '第三部分 — 她便在愤懑的泣诉中将哀声洒向苍穹；',
                  en: 'Terza parte — With these cries she cast her anguish to the heavens;',
                },
                {
                  original: 'così ne’ cori amanti mesce Amor fiamma e gel.',
                  zh: '爱神便是如此在恋人心中交织着火焰与寒冰。',
                  en: 'and so it is that in the heart of every lover burns, side-by-side, love’s flame and ice.',
                },
              ],
            },
          ],
        },
        {
          id: 'blk-mont-refs',
          type: 'references',
          items: [
            'Claudio Monteverdi, Madrigali guerrieri et amorosi (Book VIII, Amadino press, Venice, 1638); text by Ottavio Rinuccini (1562–1621).',
            'Annotated Score Edition: Typeset by Allen Garvin (CC BY-NC 4.0), 6-page full score with analytical markings and Italian/English text.',
            'Ellen Rosand, “The Descending Tetrachord: An Emblem of Lament,” The Musical Quarterly 65, no. 3 (1979): 346–359.',
          ],
        },
      ],
      score: {
        accessMode: 'free_all',
        previewPages: [1, 2, 3, 4, 5, 6],
        totalPages: 6,
        fileLanguage: 'bilingual',
        editionSource: 'Allen Garvin (CC BY-NC 4.0) · 1638 Venice Book VIII · 手写分析标注版（6 页全谱）',
        pages: [
          {
            pageNumber: 1,
            svgKey: 'monteverdi-lamento-p1',
            caption: 'p. 1 · Prima parte (mm. 1–11) — Concertato madrigal, Homophony & Imitative Text Painting',
          },
          {
            pageNumber: 2,
            svgKey: 'monteverdi-lamento-p2',
            caption: 'p. 2 · Prima parte end & Seconda parte (mm. 1–13) — Descending Tetrachord Basso Ostinato',
          },
          {
            pageNumber: 3,
            svgKey: 'monteverdi-lamento-p3',
            caption: 'p. 3 · Seconda parte (mm. 14–34) — Imitative “Miserella” Commentary',
          },
          {
            pageNumber: 4,
            svgKey: 'monteverdi-lamento-p4',
            caption: 'p. 4 · Seconda parte (mm. 35–53) — “Perché di lui mi struggo” 4–3 / 7–6 Chain of Suspensions',
          },
          {
            pageNumber: 5,
            svgKey: 'monteverdi-lamento-p5',
            caption: 'p. 5 · Seconda parte (mm. 54–69) & Terza parte (mm. 1–6) — Male Trio Summary',
          },
          {
            pageNumber: 6,
            svgKey: 'monteverdi-lamento-p6',
            caption: 'p. 6 · Monteverdi’s Performance Note (“al tempo dell’affetto dell’animo”) & Full Italian/English Text',
          },
        ],
        restrictedDownloadToken: 'signed-monteverdi-lamento-v1',
        version: '1.0',
      },
      article: {
        productId: 'prod-article-monteverdi-lamento',
        price: 12,
        currency: 'USD',
        fileFormat: 'PDF',
        fileLanguage: 'bilingual',
        usageNoteZh: '个人学习、音乐史论文与考试复习使用。',
        usageNoteEn: 'Personal study, music history essays, and exam review.',
        includesAnnotatedScore: true,
        previewParagraphsZh: [
          '克劳迪奥·蒙特威尔第（Claudio Monteverdi，1567–1643）是文艺复兴晚期至巴洛克早期的重要意大利作曲家，提倡第二实践（Seconda Pratica），强调音乐应服务于歌词及情感表达。',
          '《仙女的哀歌》收录于1638年出版的第八册牧歌集《战争与爱情牧歌》（Madrigali guerrieri et amorosi），采用三部分戏剧性结构，通过协奏式牧歌对比、A–G–F–E 固定低音以及 mm.35–38 连续延留音，将歌词情感转化为极富张力的戏剧结构。',
        ],
        previewParagraphsEn: [
          'Claudio Monteverdi (1567–1643) bridged the late Renaissance and early Baroque, advocating the Seconda Pratica so that musical syntax directly serves poetic text and emotional expression.',
          'Published in Book VIII (Madrigali guerrieri et amorosi, 1638), Lamento della ninfa combines a three-part dramatic frame, concertato madrigal dialogue, a descending A–G–F–E basso ostinato, and expressive suspension chains (mm. 35–38).',
        ],
        fullOnlySummaryZh: '含完整逐小节分析 PDF、中英意三语对照讲义与全 6 页高清手写标注谱。',
        fullOnlySummaryEn: 'Includes complete bar-by-bar analysis PDF, trilingual text study guide, and 6-page annotated score.',
        version: '1.0',
      },
      linkedPptIds: [],
      linkedTermIds: [
        'term-seconda-pratica',
        'term-concertato-madrigal',
        'term-basso-ostinato',
        'term-text-painting',
        'term-chain-of-suspensions',
      ],
      sourceNote: '谱本与歌词：Venice 1638 第八册牧歌集（Allen Garvin 制谱 CC BY-NC 4.0）· 手写标注与中英分析整理。',
    },
  ],

  // === MUSIC HISTORY PPT DECKS (Zero dead links; standalone thematic placeholder deck preserved for PRD) ===
  pptDecks: [
    {
      id: 'ppt-mh-1900',
      productId: 'prod-ppt-mh-1900',
      titleZh: '1900 年前后的西方音乐史',
      titleEn: 'Music History around 1900',
      summaryZh: '聚焦世纪之交的巴黎与维也纳文化语境、世界博览会异域音响冲击与主要作曲家脉络。本课件不强制关联单曲，独立成课。',
      summaryEn: 'Explores fin-de-siècle Paris & Vienna, the 1889 Exposition Universelle, and major composers—standalone thematic deck without required linked works.',
      objectivesZh: ['建立 1890–1913 欧洲艺术与音乐思潮时间轴', '对比德奥后浪漫与法国印象派的音响美学转向'],
      objectivesEn: ['Map European musical currents from 1890 to 1913', 'Contrast post-Romantic Vienna with Impressionist Paris'],
      deckType: 'thematic',
      category: 'history',
      level: 'undergraduate',
      fileLanguage: 'bilingual',
      eras: ['impressionist'],
      composerIds: ['debussy', 'ravel'],
      linkedWorkIds: [], // PRD Sec 08 test case: zero linked works => hides linked works section
      unlinkedWorkNames: [],
      linkedTermIds: [],
      totalSlides: 28,
      previewSlides: [1, 2, 3],
      fileFormat: 'PPTX + PDF',
      editable: true,
      classroomScopeZh: '授权单名教师在高中/本科课堂投影展示与校内 LMS 发放讲义，禁止公开转售。',
      classroomScopeEn: 'Single-teacher classroom projection & institutional LMS handout license; no public resale.',
      price: 24,
      currency: 'USD',
      chapters: [
        { id: 'ch-1900-1', titleZh: '01 时代背景与文化语境', titleEn: '01 Historical & Cultural Context', slideNumbers: [1] },
        { id: 'ch-1900-2', titleZh: '02 巴黎世博会与五声/全音阶', titleEn: '02 Paris 1889 & New Pitch Collections', slideNumbers: [2] },
        { id: 'ch-1900-3', titleZh: '03 主要作曲家群像', titleEn: '03 Key Composers Around 1900', slideNumbers: [3] },
      ],
      slides: [
        { slideNumber: 1, title: 'Music History around 1900', subtitle: 'Fin-de-siècle aesthetics, symbolism, and the dissolution of common-practice tonality', svgKey: 'mh1900-1' },
        { slideNumber: 2, title: 'Paris 1889 & Gamelan Resonance', subtitle: 'How Javanese resonance reshaped orchestral & piano texture', svgKey: 'mh1900-2' },
        { slideNumber: 3, title: 'Key Composers · Paris & Vienna', subtitle: 'Debussy, Ravel, Mahler, Strauss, and early Schoenberg', svgKey: 'mh1900-3' },
      ],
      version: '1.1',
      published: true,
    },
  ],

  // === MUSIC TERMS (Real musicological terms linked directly to Monteverdi《仙女的哀歌》) ===
  terms: [
    {
      id: 'term-seconda-pratica',
      category: 'harmony',
      nameZh: '第二实践',
      nameEn: 'Seconda Pratica',
      aliases: ['第二实践', 'Seconda Pratica', '现代风格'],
      definitionZh:
        '蒙特威尔第于 17 世纪初提出的美学原则，与文艺复兴严格对位规范（Prima Pratica / 第一实践）相对，主张“歌词是音乐的主人，而非仆人”，允许为情感表达打破传统不协和音处理规则。',
      definitionEn:
        'Aesthetic principle championed by Claudio Monteverdi in the early 17th century—contrasted with Renaissance Prima Pratica—asserting that poetic text commands musical grammar, justifying expressive dissonance.',
      inquiryPromptZh:
        '探究问题：在《仙女的哀歌》第二部分 mm.35–38 中，蒙特威尔第如何通过不协和延留音直接回应「Perché di lui mi struggo」的词意？',
      inquiryPromptEn:
        'Open inquiry: In Lamento della ninfa (Seconda parte, mm. 35–38), how do Monteverdi’s dissonant suspensions embody the meaning of “Perché di lui mi struggo”?',
      linkedWorkIds: ['monteverdi-lamento-della-ninfa'],
      comparisonNoteZh: '结合第 6 页蒙特威尔第本人序言中关于 “al tempo dell’affetto dell’animo”（心灵情感的节拍）的指示一并阅读。',
      comparisonNoteEn: 'Read alongside Monteverdi’s own preface on Score p. 6 calling for “al tempo dell’affetto dell’animo.”',
    },
    {
      id: 'term-concertato-madrigal',
      category: 'texture',
      nameZh: '协奏式牧歌',
      nameEn: 'Concertato Madrigal',
      aliases: ['协奏式牧歌', 'Concertato Madrigal', '通奏低音', 'Basso Continuo'],
      definitionZh:
        '兴起于 16 世纪末至 17 世纪初的一种牧歌体裁，结合独唱、重唱及器乐伴奏，通过不同声部组合、音色及织体之间的对比与对话，增强音乐的戏剧性，通常包含通奏低音（Basso Continuo）。',
      definitionEn:
        'A late 16th- and early 17th-century madrigal genre combining solo voice, vocal ensemble, and instrumental accompaniment (usually with basso continuo) to heighten dramatic contrast and dialogue.',
      inquiryPromptZh:
        '探究问题：在《仙女的哀歌》中，为什么第一、三部分由男声三重唱独立叙述，而第二部分却让男声以轻柔的「Miserella」退入伴唱位置？',
      inquiryPromptEn:
        'Open inquiry: Why does the male trio narrate independently in Prima and Terza parte yet recede into soft “Miserella” commentary during Seconda parte?',
      linkedWorkIds: ['monteverdi-lamento-della-ninfa'],
      comparisonNoteZh: '对照第 1、2、5 页谱面即可直观看到主调叙述（Homophony）与独唱—重唱戏剧对话之间的织体切换。',
      comparisonNoteEn: 'Compare Score pp. 1, 2, and 5 to see the shift between homophonic framing and solo-vs-trio dramatic dialogue.',
    },
    {
      id: 'term-basso-ostinato',
      category: 'form',
      nameZh: '固定低音',
      nameEn: 'Basso Ostinato',
      aliases: ['固定低音', 'Basso Ostinato', '下行四音列', 'Emblem of Lament', 'Lament Bass'],
      definitionZh:
        '在低音声部持续规律重复的简短乐汇或音型。早期巴洛克哀歌中常采用 A–G–F–E 自然音下行四音列（Descending Diatonic Tetrachord），被音乐学家 Ellen Rosand 称为「Emblem of Lament」（哀歌的象征）。',
      definitionEn:
        'A persistently repeating bass pattern. In early Baroque laments, the descending diatonic tetrachord (A–G–F–E) became what Ellen Rosand termed the “Emblem of Lament.”',
      inquiryPromptZh:
        '探究问题：当低音每两小节机械重复 A–G–F–E 时，女高音的乐句边界为什么刻意不与低音小节线对齐？',
      inquiryPromptEn:
        'Open inquiry: While the bass repeats A–G–F–E every two measures, why do the soprano’s phrases deliberately cross over those two-bar boundaries?',
      linkedWorkIds: ['monteverdi-lamento-della-ninfa'],
      comparisonNoteZh: '可在第 2 页底部通奏低音行（Continuo）橙色高亮标记处直接看到每两小节循环的 A–G–F–E。',
      comparisonNoteEn: 'Look at the orange-highlighted Continuo line on Score p. 2 showing the repeating two-bar A–G–F–E cycle.',
    },
    {
      id: 'term-text-painting',
      category: 'counterpoint',
      nameZh: '歌词描绘',
      nameEn: 'Text Painting',
      aliases: ['歌词描绘', 'Text Painting', '音画法', 'Word Painting', 'Imitative Polyphony'],
      definitionZh:
        '作曲家运用音高走向、节奏型态、模仿复调或和声色彩等音乐手段，直接模拟或象征歌词字面意象与情绪状态的写作手法。',
      definitionEn:
        'Musical depiction of literal poetic imagery or emotional states through pitch contour, rhythm, imitative polyphony, or harmonic color.',
      inquiryPromptZh:
        '探究问题：观察第 1 页 mm.9–12，声部依次模仿进入如何让听众在视觉与听觉上同时感到「or qua, or là」（四处徘徊）？',
      inquiryPromptEn:
        'Open inquiry: On Score p. 1 (mm. 9–12), how do staggered imitative entries make the listener hear the wandering motion of “or qua, or là”?',
      linkedWorkIds: ['monteverdi-lamento-della-ninfa'],
      comparisonNoteZh: '第 1 页 mm.5–12 同时包含了 “pallidetto”（苍白）、“dolor”（悲痛）以及 “sì calpestando fiori / errava or qua, or là” 的模仿复调描绘。',
      comparisonNoteEn: 'Score p. 1 (mm. 5–12) features vivid text painting on “pallidetto,” “dolor,” and imitative entries on “or qua, or là.”',
    },
    {
      id: 'term-chain-of-suspensions',
      category: 'harmony',
      nameZh: '连续延留音',
      nameEn: 'Chain of Suspensions',
      aliases: ['连续延留音', 'Chain of Suspensions', '延留音', '4-3', '7-6'],
      definitionZh:
        '多个延留音首尾相接形成连续不协和—解决—再不协和的声部推进（如由 4–3 转向 7–6），持续制造情感张力与心理挣扎感。',
      definitionEn:
        'A consecutive sequence of suspensions (such as 4–3 progressing to 7–6) in which each resolution immediately generates a new dissonance, sustaining intense emotional tension.',
      inquiryPromptZh:
        '探究问题：在《仙女的哀歌》第 4 页 mm.35–38，为什么延留音从 4–3 转向 7–6 时痛苦感反而进一步升级？',
      inquiryPromptEn:
        'Open inquiry: On Score p. 4 (mm. 35–38), why does shifting from 4–3 to 7–6 suspensions intensify the nymph’s anguish?',
      linkedWorkIds: ['monteverdi-lamento-della-ninfa'],
      comparisonNoteZh: '见第 4 页上方绿色方框批注：4–3 与 7–6 交替呈现 dissonance & consonance。',
      comparisonNoteEn: 'See the green analytical box at the top of Score p. 4 marking the alternating 4–3 and 7–6 suspensions.',
    },
  ],

  // === MUSIC STORIES (Cleanly updated with real Monteverdi link where relevant) ===
  stories: [
    {
      id: 'story-monteverdi-seconda-pratica',
      kind: 'short_essay',
      titleZh: '威尼斯 1638：《战争与爱情牧歌》与“心灵的节拍”',
      titleEn: 'Venice 1638: Madrigali guerrieri et amorosi and “The Tempo of the Soul”',
      subtitleZh: '71 岁的蒙特威尔第为何在《仙女的哀歌》谱末特意写下一段演奏指南？',
      subtitleEn: 'Why the 71-year-old Monteverdi added an extraordinary performance preface to Lamento della ninfa.',
      paragraphsZh: [
        '1638 年，年逾七旬的蒙特威尔第在威尼斯出版了《第八册牧歌集：战争与爱情牧歌》。在《仙女的哀歌》这首短小却震撼人心的作品中，他不仅用 A–G–F–E 固定低音写就了后世巴洛克哀歌的范式，更罕见地写明了记谱与排练指示。',
        '蒙特威尔第特意区分了两种时间：首尾叙述段依“手的拍子”（al tempo della mano）稳定行进，而中段仙女的哭诉必须依“心灵情感的节奏”（al tempo dell’affetto dell’animo）自由伸缩——三位男声必须倾听并顺应她的呼吸，而非强迫哀痛服从机械节拍。',
      ],
      paragraphsEn: [
        'In 1638, at age seventy-one, Claudio Monteverdi published his Eighth Book of Madrigals in Venice. In Lamento della ninfa, he not only codified the descending tetrachord lament bass, but added a remarkable performance note at the end of the score.',
        'Monteverdi contrasted two kinds of musical time: the framing narrative moves in the steady tempo of the hand (al tempo della mano), whereas the weeping nymph must sing in the tempo of the soul’s affect (al tempo dell’affetto dell’animo)—with the male trio listening and bending to her grief.',
      ],
      figures: ['Claudio Monteverdi', 'Ottavio Rinuccini'],
      linkedWorkIds: ['monteverdi-lamento-della-ninfa'],
      sourceNote: '史料参考：Monteverdi《战争与爱情牧歌》1638 威尼斯初版序言；Ellen Rosand (1979)。',
      publishedAt: '2026-12-20',
    },
  ],

  // === INITIAL DEMO ORDERS (PRD Sec 03 & 04: paid / pending / link_expired state machine) ===
  orders: [
    {
      orderId: 'ORD-20261220-1638',
      email: 'student@demo.slothmusic.org',
      productId: 'prod-article-monteverdi-lamento',
      productKind: 'article',
      titleZh: '《仙女的哀歌》完整分析文章 + 6 页手写标注谱',
      titleEn: 'Lamento della ninfa · Full Analysis + 6-Page Annotated Score',
      price: 12,
      currency: 'USD',
      status: 'pending_confirmation',
      createdAt: '2026-12-20T14:00:00Z',
      version: '1.0',
      fileLanguage: 'bilingual',
      includedItemsZh: ['深度分析文章 PDF（中英意三语对照）', '完整 6 页手写分析标注谱'],
      includedItemsEn: ['Full Analysis Article PDF (Bilingual + Italian text)', 'Complete 6-page Annotated Score'],
    },
    {
      orderId: 'ORD-20261215-3092',
      email: 'teacher@demo.slothmusic.org',
      productId: 'prod-ppt-mh-1900',
      productKind: 'ppt',
      titleZh: '教学课件 PPT：1900 年前后的西方音乐史',
      titleEn: 'Teaching PPT: Music History around 1900',
      price: 24,
      currency: 'USD',
      status: 'link_expired',
      createdAt: '2026-12-15T09:15:00Z',
      version: '1.1',
      fileLanguage: 'bilingual',
      includedItemsZh: ['可编辑 PPTX 课件（28 页）', '课堂授权许可说明'],
      includedItemsEn: ['Editable PPTX Deck (28 slides)', 'Classroom License Note'],
    },
  ],
};
