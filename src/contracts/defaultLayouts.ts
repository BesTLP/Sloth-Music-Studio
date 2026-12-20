import type { DesignTokens, PageLayoutDocument, PageLayoutId } from './layout.types';

export const DEFAULT_DESIGN_TOKENS: DesignTokens = {
  "schemaVersion": "1.0",
  "updatedAt": "2026-12-20T05:45:00.000Z",
  "colors": {
    "paperWarm": "#FBF2EE",
    "paperMuted": "#EBE4E0",
    "shelfWallStart": "#F9C99B",
    "shelfWallEnd": "#D4AB8A",
    "inkBlue": "#1E3A6D",
    "inkAccent": "#0734C0",
    "selectionBg": "#E4EBF9",
    "brickRed": "#89271B",
    "bodyText": "#22262E",
    "mutedText": "#665E58",
    "hairline": "#DDD3CC",
    "goldAccent": "#D7AE66"
  },
  "typography": {
    "serifZh": "'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif",
    "serifEn": "Georgia, 'Cormorant Garamond', 'Times New Roman', serif",
    "bodySizePx": 17,
    "navSizePx": 16,
    "genreDeltaPx": 2
  },
  "spacing": {
    "pagePaddingPx": 40,
    "panelGapPx": 24
  }
};

export const DEFAULT_LAYOUTS: Record<PageLayoutId, PageLayoutDocument> = {
  "chrome-header": {
    "schemaVersion": "1.0",
    "pageId": "chrome-header",
    "title": {
      "zh": "全局导航页眉",
      "en": "Global Navigation Header"
    },
    "canvas": {
      "width": 1440,
      "height": 68,
      "background": "transparent"
    },
    "updatedAt": "2026-12-20T05:45:00.000Z",
    "layers": [
      {
        "id": "hdr_brand",
        "name": "品牌标识 sloth music",
        "kind": "button",
        "slot": "nav.brand",
        "visible": true,
        "frame": {
          "x": 38,
          "y": 11,
          "w": 200,
          "h": 42,
          "zIndex": 20,
          "mobileOrder": 1
        },
        "style": {
          "fontFamily": "Georgia, 'Cormorant Garamond', serif",
          "fontSize": 30,
          "fontWeight": 500,
          "color": "#141210",
          "backgroundColor": "transparent",
          "textAlign": "left",
          "letterSpacing": "-0.02em"
        },
        "content": {
          "zh": "sloth music",
          "en": "sloth music"
        }
      },
      {
        "id": "hdr_nav_score",
        "name": "导航 · 谱例分析",
        "kind": "button",
        "slot": "nav.scoreAnalysis",
        "visible": true,
        "frame": {
          "x": 496,
          "y": 16,
          "w": 124,
          "h": 34,
          "zIndex": 20,
          "mobileOrder": 2
        },
        "style": {
          "fontSize": 16,
          "fontWeight": 500,
          "color": "#1A1816",
          "backgroundColor": "transparent",
          "textAlign": "center"
        },
        "content": {
          "zh": "谱例分析",
          "en": "Score Analysis"
        }
      },
      {
        "id": "hdr_nav_ppt",
        "name": "导航 · 音乐历史PPT",
        "kind": "button",
        "slot": "nav.ppt",
        "visible": true,
        "frame": {
          "x": 626,
          "y": 16,
          "w": 152,
          "h": 34,
          "zIndex": 20,
          "mobileOrder": 3
        },
        "style": {
          "fontSize": 16,
          "fontWeight": 400,
          "color": "#262320",
          "backgroundColor": "transparent",
          "textAlign": "center"
        },
        "content": {
          "zh": "音乐历史PPT",
          "en": "Music History PPT"
        }
      },
      {
        "id": "hdr_nav_terms",
        "name": "导航 · 音乐术语",
        "kind": "button",
        "slot": "nav.terms",
        "visible": true,
        "frame": {
          "x": 780,
          "y": 16,
          "w": 96,
          "h": 34,
          "zIndex": 20,
          "mobileOrder": 4
        },
        "style": {
          "fontSize": 16,
          "fontWeight": 400,
          "color": "#262320",
          "backgroundColor": "transparent",
          "textAlign": "center"
        },
        "content": {
          "zh": "音乐术语",
          "en": "Terms"
        }
      },
      {
        "id": "hdr_nav_stories",
        "name": "导航 · 音乐小故事",
        "kind": "button",
        "slot": "nav.stories",
        "visible": true,
        "frame": {
          "x": 882,
          "y": 16,
          "w": 112,
          "h": 34,
          "zIndex": 20,
          "mobileOrder": 5
        },
        "style": {
          "fontSize": 16,
          "fontWeight": 400,
          "color": "#262320",
          "backgroundColor": "transparent",
          "textAlign": "center"
        },
        "content": {
          "zh": "音乐小故事",
          "en": "Stories"
        }
      },
      {
        "id": "hdr_purchases",
        "name": "已购资料快捷入口（可选）",
        "kind": "button",
        "slot": "nav.purchasesBtn",
        "visible": false,
        "frame": {
          "x": 1228,
          "y": 16,
          "w": 46,
          "h": 34,
          "zIndex": 22,
          "mobileOrder": 6
        },
        "style": {
          "fontSize": 14,
          "color": "#262320",
          "backgroundColor": "transparent",
          "borderRadius": 6
        },
        "content": {
          "zh": "已购",
          "en": "Orders"
        }
      },
      {
        "id": "hdr_search",
        "name": "全局搜索按钮",
        "kind": "button",
        "slot": "nav.searchBtn",
        "visible": true,
        "frame": {
          "x": 1286,
          "y": 15,
          "w": 36,
          "h": 34,
          "zIndex": 22,
          "mobileOrder": 7
        },
        "style": {
          "fontSize": 18,
          "color": "#181614",
          "backgroundColor": "transparent",
          "borderRadius": 6
        },
        "content": {
          "zh": "搜索",
          "en": "Search"
        }
      },
      {
        "id": "hdr_lang",
        "name": "中 / EN 切换",
        "kind": "button",
        "slot": "nav.langToggle",
        "visible": true,
        "frame": {
          "x": 1336,
          "y": 16,
          "w": 72,
          "h": 34,
          "zIndex": 22,
          "mobileOrder": 8
        },
        "style": {
          "fontSize": 15,
          "fontWeight": 500,
          "color": "#181614",
          "backgroundColor": "transparent",
          "letterSpacing": "0.02em"
        },
        "content": {
          "zh": "中 / EN",
          "en": "中 / EN"
        }
      }
    ]
  },
  "shelf": {
    "schemaVersion": "1.0",
    "pageId": "shelf",
    "title": {
      "zh": "作曲家书架首页",
      "en": "Composer Bookshelf Home"
    },
    "canvas": {
      "width": 1440,
      "height": 812,
      "background": "linear-gradient(90deg, #FAE0C7 0%, #F1D3B9 55%, #E7C6AC 100%)"
    },
    "updatedAt": "2026-12-20T05:45:00.000Z",
    "layers": [
      {
        "id": "shelf_tree_shadow",
        "name": "微风树影与暖阳窗框投影层",
        "kind": "widget",
        "slot": "shelf.treeShadow",
        "visible": true,
        "frame": {
          "x": 0,
          "y": 0,
          "w": 1440,
          "h": 812,
          "zIndex": 4,
          "mobileHidden": true
        },
        "style": {
          "opacity": 1
        }
      },
      {
        "id": "shelf_sub_brand",
        "name": "副标题 THE COMPOSER LIBRARY",
        "kind": "text",
        "slot": "shelf.subBrand",
        "visible": true,
        "frame": {
          "x": 40,
          "y": 65,
          "w": 296,
          "h": 22,
          "zIndex": 14,
          "mobileOrder": 1
        },
        "style": {
          "fontFamily": "Georgia, 'Cormorant Garamond', serif",
          "fontSize": 13,
          "fontWeight": 500,
          "letterSpacing": "0.16em",
          "color": "#342B24"
        },
        "content": {
          "zh": "THE COMPOSER LIBRARY",
          "en": "THE COMPOSER LIBRARY"
        }
      },
      {
        "id": "shelf_composer_dd",
        "name": "作曲家 A–Z 索引下拉",
        "kind": "widget",
        "slot": "shelf.composerDropdown",
        "visible": true,
        "frame": {
          "x": 1192,
          "y": 60,
          "w": 102,
          "h": 30,
          "zIndex": 30,
          "mobileOrder": 2
        },
        "style": {
          "fontSize": 15,
          "color": "#26201C",
          "backgroundColor": "transparent"
        },
        "content": {
          "zh": "作曲家",
          "en": "Composers"
        }
      },
      {
        "id": "shelf_period_dd",
        "name": "时期筛选下拉",
        "kind": "widget",
        "slot": "shelf.periodDropdown",
        "visible": true,
        "frame": {
          "x": 1298,
          "y": 60,
          "w": 108,
          "h": 30,
          "zIndex": 30,
          "mobileOrder": 3
        },
        "style": {
          "fontSize": 15,
          "color": "#26201C",
          "backgroundColor": "transparent"
        },
        "content": {
          "zh": "巴洛克",
          "en": "Baroque"
        }
      },
      {
        "id": "shelf_prev_btn",
        "name": "上一册箭头",
        "kind": "button",
        "slot": "shelf.prevBookBtn",
        "visible": true,
        "frame": {
          "x": 60,
          "y": 334,
          "w": 30,
          "h": 28,
          "zIndex": 22,
          "mobileOrder": 5
        },
        "style": {
          "fontSize": 16,
          "color": "#1E1A17",
          "backgroundColor": "transparent",
          "borderRadius": 6
        },
        "content": {
          "zh": "←",
          "en": "←"
        }
      },
      {
        "id": "shelf_counter",
        "name": "书架序号 01 —— 09",
        "kind": "widget",
        "slot": "shelf.counter",
        "visible": true,
        "frame": {
          "x": 92,
          "y": 335,
          "w": 122,
          "h": 26,
          "zIndex": 20,
          "mobileOrder": 6
        },
        "style": {
          "fontFamily": "Georgia, serif",
          "fontSize": 15,
          "color": "#1E1A17",
          "letterSpacing": "0.06em"
        }
      },
      {
        "id": "shelf_next_btn",
        "name": "下一册箭头",
        "kind": "button",
        "slot": "shelf.nextBookBtn",
        "visible": true,
        "frame": {
          "x": 216,
          "y": 334,
          "w": 30,
          "h": 28,
          "zIndex": 22,
          "mobileOrder": 7
        },
        "style": {
          "fontSize": 16,
          "color": "#1E1A17",
          "backgroundColor": "transparent",
          "borderRadius": 6
        },
        "content": {
          "zh": "→",
          "en": "→"
        }
      },
      {
        "id": "shelf_composer_orig",
        "name": "作曲家原文姓名",
        "kind": "widget",
        "slot": "shelf.composerOriginalName",
        "visible": true,
        "frame": {
          "x": 60,
          "y": 384,
          "w": 440,
          "h": 134,
          "zIndex": 20,
          "mobileOrder": 8
        },
        "style": {
          "fontFamily": "Georgia, 'Cormorant Garamond', serif",
          "fontSize": 52,
          "fontWeight": 400,
          "lineHeight": 1.1,
          "color": "#141210"
        }
      },
      {
        "id": "shelf_composer_zh",
        "name": "作曲家中文名与生卒年",
        "kind": "widget",
        "slot": "shelf.composerZhMeta",
        "visible": true,
        "frame": {
          "x": 64,
          "y": 518,
          "w": 340,
          "h": 34,
          "zIndex": 20,
          "mobileOrder": 9
        },
        "style": {
          "fontSize": 21,
          "fontWeight": 400,
          "color": "#26201C",
          "letterSpacing": "0.04em"
        }
      },
      {
        "id": "shelf_open_btn",
        "name": "打开作品集按钮",
        "kind": "button",
        "slot": "shelf.openCollectionBtn",
        "visible": true,
        "frame": {
          "x": 64,
          "y": 572,
          "w": 138,
          "h": 36,
          "zIndex": 24,
          "mobileOrder": 10
        },
        "style": {
          "fontSize": 17,
          "fontWeight": 500,
          "color": "#161412",
          "backgroundColor": "transparent",
          "border": "0px solid transparent",
          "padding": "2px 0",
          "hoverColor": "#1E3A6D"
        },
        "content": {
          "zh": "打开作品集 ↗",
          "en": "Open Collection ↗"
        }
      },
      {
        "id": "shelf_book_stage",
        "name": "3D 书架舞台（按时间固定排序 · 原地展开）",
        "kind": "widget",
        "slot": "shelf.bookStage",
        "visible": true,
        "frame": {
          "x": 526,
          "y": 126,
          "w": 894,
          "h": 540,
          "zIndex": 18,
          "mobileOrder": 4
        },
        "style": {}
      },
      {
        "id": "shelf_wood_plank",
        "name": "实木搁板",
        "kind": "widget",
        "slot": "shelf.woodenShelf",
        "visible": true,
        "frame": {
          "x": 0,
          "y": 664,
          "w": 1440,
          "h": 66,
          "zIndex": 15,
          "mobileHidden": true
        },
        "style": {}
      },
      {
        "id": "shelf_period_label",
        "name": "底部时期中英标签",
        "kind": "widget",
        "slot": "shelf.periodLabel",
        "visible": true,
        "frame": {
          "x": 52,
          "y": 748,
          "w": 240,
          "h": 30,
          "zIndex": 20,
          "mobileOrder": 11
        },
        "style": {
          "fontSize": 16,
          "color": "#2E251F",
          "letterSpacing": "0.08em"
        }
      },
      {
        "id": "shelf_timeline",
        "name": "底部年代时间轴",
        "kind": "widget",
        "slot": "shelf.timeline",
        "visible": true,
        "frame": {
          "x": 329,
          "y": 738,
          "w": 1064,
          "h": 58,
          "zIndex": 22,
          "mobileOrder": 12
        },
        "style": {
          "color": "#2A221C"
        }
      }
    ]
  },
  "reader-catalog": {
    "schemaVersion": "1.0",
    "pageId": "reader-catalog",
    "title": {
      "zh": "读谱页 · 曲目目录",
      "en": "Score Reader · Works Catalog"
    },
    "canvas": {
      "width": 1440,
      "height": 744,
      "background": "linear-gradient(90deg, #EBE4E0 0%, #EBE4E0 50%, #FBF2EE 50%, #FBF2EE 100%)"
    },
    "updatedAt": "2026-12-20T05:45:00.000Z",
    "layers": [
      {
        "id": "rc_back_shelf",
        "name": "返回书架按钮",
        "kind": "button",
        "slot": "reader.backToShelfBtn",
        "visible": true,
        "frame": {
          "x": 45,
          "y": 24,
          "w": 128,
          "h": 30,
          "zIndex": 22,
          "mobileOrder": 1
        },
        "style": {
          "fontSize": 15,
          "color": "#262320",
          "backgroundColor": "transparent",
          "hoverColor": "#1E3A6D"
        },
        "content": {
          "zh": "← 返回书架",
          "en": "← Back to Shelf"
        }
      },
      {
        "id": "rc_score_stage",
        "name": "左栏 A4 手写标注谱舞台",
        "kind": "widget",
        "slot": "reader.scoreStage",
        "visible": true,
        "frame": {
          "x": 178,
          "y": 57,
          "w": 397,
          "h": 609,
          "zIndex": 16,
          "mobileOrder": 2
        },
        "style": {
          "backgroundColor": "#FCF9F4",
          "borderRadius": 4,
          "boxShadow": "0 14px 34px rgba(42, 32, 24, 0.14)"
        }
      },
      {
        "id": "rc_zoom_controls",
        "name": "谱页缩放与全屏控件",
        "kind": "widget",
        "slot": "reader.zoomControls",
        "visible": true,
        "frame": {
          "x": 274,
          "y": 684,
          "w": 96,
          "h": 30,
          "zIndex": 22,
          "mobileOrder": 3
        },
        "style": {
          "fontSize": 14,
          "color": "#2D2722"
        }
      },
      {
        "id": "rc_page_controls",
        "name": "谱页翻页控件",
        "kind": "widget",
        "slot": "reader.pageControls",
        "visible": true,
        "frame": {
          "x": 376,
          "y": 684,
          "w": 124,
          "h": 30,
          "zIndex": 22,
          "mobileOrder": 4
        },
        "style": {
          "fontSize": 14,
          "color": "#2D2722"
        }
      },
      {
        "id": "rc_composer_header",
        "name": "右栏作曲家头像与生卒信息",
        "kind": "widget",
        "slot": "reader.composerHeader",
        "visible": true,
        "frame": {
          "x": 774,
          "y": 50,
          "w": 616,
          "h": 110,
          "zIndex": 18,
          "mobileOrder": 5
        },
        "style": {
          "color": "#181614"
        }
      },
      {
        "id": "rc_genre_catalog",
        "name": "右栏体裁手风琴曲目目录",
        "kind": "widget",
        "slot": "reader.genreCatalog",
        "visible": true,
        "frame": {
          "x": 768,
          "y": 180,
          "w": 626,
          "h": 544,
          "zIndex": 18,
          "mobileOrder": 6
        },
        "style": {
          "fontSize": 16,
          "color": "#22262E"
        }
      }
    ]
  },
  "reader-analysis": {
    "schemaVersion": "1.0",
    "pageId": "reader-analysis",
    "title": {
      "zh": "读谱页 · 器乐与艺术歌曲分析",
      "en": "Score Reader · Analysis & Lyrics"
    },
    "canvas": {
      "width": 1440,
      "height": 744,
      "background": "linear-gradient(90deg, #EBE4E0 0%, #EBE4E0 50%, #FBF2EE 50%, #FBF2EE 100%)"
    },
    "updatedAt": "2026-12-20T05:45:00.000Z",
    "layers": [
      {
        "id": "ra_back_shelf",
        "name": "返回书架按钮",
        "kind": "button",
        "slot": "reader.backToShelfBtn",
        "visible": true,
        "frame": {
          "x": 45,
          "y": 24,
          "w": 128,
          "h": 30,
          "zIndex": 22,
          "mobileOrder": 1
        },
        "style": {
          "fontSize": 15,
          "color": "#262320",
          "backgroundColor": "transparent",
          "hoverColor": "#1E3A6D"
        },
        "content": {
          "zh": "← 返回书架",
          "en": "← Back to Shelf"
        }
      },
      {
        "id": "ra_score_stage",
        "name": "左栏 A4 手写标注谱舞台",
        "kind": "widget",
        "slot": "reader.scoreStage",
        "visible": true,
        "frame": {
          "x": 168,
          "y": 57,
          "w": 418,
          "h": 609,
          "zIndex": 16,
          "mobileOrder": 2
        },
        "style": {
          "backgroundColor": "#FCF9F4",
          "borderRadius": 4,
          "boxShadow": "0 14px 34px rgba(42, 32, 24, 0.14)"
        }
      },
      {
        "id": "ra_zoom_controls",
        "name": "谱页缩放与全屏控件",
        "kind": "widget",
        "slot": "reader.zoomControls",
        "visible": true,
        "frame": {
          "x": 274,
          "y": 684,
          "w": 96,
          "h": 30,
          "zIndex": 22,
          "mobileOrder": 3
        },
        "style": {
          "fontSize": 14,
          "color": "#2D2722"
        }
      },
      {
        "id": "ra_page_controls",
        "name": "谱页翻页控件",
        "kind": "widget",
        "slot": "reader.pageControls",
        "visible": true,
        "frame": {
          "x": 376,
          "y": 684,
          "w": 124,
          "h": 30,
          "zIndex": 22,
          "mobileOrder": 4
        },
        "style": {
          "fontSize": 14,
          "color": "#2D2722"
        }
      },
      {
        "id": "ra_back_catalog",
        "name": "返回作品目录按钮",
        "kind": "button",
        "slot": "reader.backToCatalogBtn",
        "visible": true,
        "frame": {
          "x": 762,
          "y": 24,
          "w": 164,
          "h": 30,
          "zIndex": 22,
          "mobileOrder": 5
        },
        "style": {
          "fontSize": 15,
          "color": "#262320",
          "backgroundColor": "transparent",
          "hoverColor": "#1E3A6D"
        },
        "content": {
          "zh": "← 返回作品目录",
          "en": "← Back to Catalog"
        }
      },
      {
        "id": "ra_work_heading",
        "name": "作品标题与出处",
        "kind": "widget",
        "slot": "reader.workHeading",
        "visible": true,
        "frame": {
          "x": 766,
          "y": 72,
          "w": 626,
          "h": 110,
          "zIndex": 18,
          "mobileOrder": 6
        },
        "style": {
          "color": "#161412"
        }
      },
      {
        "id": "ra_analysis_scroll",
        "name": "独立滚动分析与歌词对译正文区",
        "kind": "widget",
        "slot": "reader.analysisScroll",
        "visible": true,
        "frame": {
          "x": 766,
          "y": 196,
          "w": 626,
          "h": 448,
          "zIndex": 16,
          "mobileOrder": 7
        },
        "style": {
          "fontSize": 17,
          "lineHeight": 1.68,
          "color": "#22262E"
        }
      },
      {
        "id": "ra_full_article_btn",
        "name": "完整分析文章入口",
        "kind": "button",
        "slot": "reader.fullArticleBtn",
        "visible": true,
        "frame": {
          "x": 766,
          "y": 668,
          "w": 150,
          "h": 36,
          "zIndex": 24,
          "mobileOrder": 8
        },
        "style": {
          "fontSize": 16,
          "fontWeight": 500,
          "color": "#1A1816",
          "backgroundColor": "transparent",
          "hoverColor": "#1E3A6D"
        },
        "content": {
          "zh": "完整分析文章 ↗",
          "en": "Full Analysis Article ↗"
        }
      },
      {
        "id": "ra_download_score_btn",
        "name": "标注谱下载入口",
        "kind": "button",
        "slot": "reader.downloadScoreBtn",
        "visible": true,
        "frame": {
          "x": 946,
          "y": 668,
          "w": 148,
          "h": 36,
          "zIndex": 24,
          "mobileOrder": 9
        },
        "style": {
          "fontSize": 16,
          "fontWeight": 500,
          "color": "#1A1816",
          "backgroundColor": "transparent",
          "hoverColor": "#1E3A6D"
        },
        "content": {
          "zh": "标注谱下载 ↓",
          "en": "Annotated Score ↓"
        }
      }
    ]
  },
  "work-article": {
    "schemaVersion": "1.0",
    "pageId": "work-article",
    "title": {
      "zh": "完整作品分析与购买页",
      "en": "Full Work Analysis & Purchase"
    },
    "canvas": {
      "width": 1440,
      "height": 744,
      "background": "linear-gradient(90deg, #FBF2EE 0%, #FBF2EE 66%, #EBE4E0 66%, #EBE4E0 100%)"
    },
    "updatedAt": "2026-12-20T05:45:00.000Z",
    "layers": [
      {
        "id": "wa_back_btn",
        "name": "返回读谱页",
        "kind": "button",
        "slot": "article.backBtn",
        "visible": true,
        "frame": {
          "x": 48,
          "y": 22,
          "w": 160,
          "h": 30,
          "zIndex": 22,
          "mobileOrder": 1
        },
        "style": {
          "fontSize": 15,
          "color": "#262320",
          "backgroundColor": "transparent"
        },
        "content": {
          "zh": "← 返回读谱页",
          "en": "← Back to Reader"
        }
      },
      {
        "id": "wa_header",
        "name": "作品标题与版本信息头",
        "kind": "widget",
        "slot": "article.header",
        "visible": true,
        "frame": {
          "x": 48,
          "y": 60,
          "w": 864,
          "h": 112,
          "zIndex": 18,
          "mobileOrder": 2
        },
        "style": {
          "color": "#161412"
        }
      },
      {
        "id": "wa_content_body",
        "name": "完整文章试读、曲式表与局部谱例区",
        "kind": "widget",
        "slot": "article.contentBody",
        "visible": true,
        "frame": {
          "x": 48,
          "y": 184,
          "w": 864,
          "h": 532,
          "zIndex": 16,
          "mobileOrder": 3
        },
        "style": {
          "fontSize": 17,
          "lineHeight": 1.75,
          "color": "#22262E"
        }
      },
      {
        "id": "wa_purchase_sidebar",
        "name": "右侧文件清单、购买与关联课件面板",
        "kind": "widget",
        "slot": "article.purchaseSidebar",
        "visible": true,
        "frame": {
          "x": 988,
          "y": 54,
          "w": 404,
          "h": 662,
          "zIndex": 20,
          "mobileOrder": 4
        },
        "style": {
          "backgroundColor": "#FBF2EE",
          "border": "1px solid #DDD3CC",
          "borderRadius": 6,
          "padding": "22px"
        }
      }
    ]
  },
  "ppt": {
    "schemaVersion": "1.0",
    "pageId": "ppt",
    "title": {
      "zh": "音乐历史PPT 课件库",
      "en": "Music History PPT Library"
    },
    "canvas": {
      "width": 1440,
      "height": 744,
      "background": "linear-gradient(90deg, #FBF2EE 0%, #FBF2EE 40%, #EBE4E0 40%, #EBE4E0 100%)"
    },
    "updatedAt": "2026-12-20T05:45:00.000Z",
    "layers": [
      {
        "id": "ppt_header",
        "name": "课件页眉标题",
        "kind": "text",
        "slot": "ppt.header",
        "visible": true,
        "frame": {
          "x": 48,
          "y": 20,
          "w": 520,
          "h": 40,
          "zIndex": 18,
          "mobileOrder": 1
        },
        "style": {
          "fontSize": 26,
          "fontWeight": 500,
          "color": "#161412"
        },
        "content": {
          "zh": "音乐历史与教学课件 PPT",
          "en": "Music History & Teaching PPT"
        }
      },
      {
        "id": "ppt_filters",
        "name": "类型 / 分类 / 程度 / 语言筛选栏",
        "kind": "widget",
        "slot": "ppt.filters",
        "visible": true,
        "frame": {
          "x": 48,
          "y": 68,
          "w": 1344,
          "h": 44,
          "zIndex": 22,
          "mobileOrder": 2
        },
        "style": {}
      },
      {
        "id": "ppt_index_list",
        "name": "左侧课程索引与章节列表（40%）",
        "kind": "widget",
        "slot": "ppt.indexList",
        "visible": true,
        "frame": {
          "x": 48,
          "y": 124,
          "w": 504,
          "h": 592,
          "zIndex": 18,
          "mobileOrder": 3
        },
        "style": {}
      },
      {
        "id": "ppt_slide_stack",
        "name": "右侧横版纸叠幻灯片与样页缩略图（60%）",
        "kind": "widget",
        "slot": "ppt.slideStack",
        "visible": true,
        "frame": {
          "x": 608,
          "y": 124,
          "w": 784,
          "h": 420,
          "zIndex": 18,
          "mobileOrder": 4
        },
        "style": {}
      },
      {
        "id": "ppt_meta_purchase",
        "name": "课件参数、课堂授权与购买面板",
        "kind": "widget",
        "slot": "ppt.metaPurchase",
        "visible": true,
        "frame": {
          "x": 608,
          "y": 558,
          "w": 784,
          "h": 158,
          "zIndex": 20,
          "mobileOrder": 5
        },
        "style": {
          "backgroundColor": "#FBF2EE",
          "border": "1px solid #DDD3CC",
          "borderRadius": 6,
          "padding": "16px 20px"
        }
      }
    ]
  },
  "terms": {
    "schemaVersion": "1.0",
    "pageId": "terms",
    "title": {
      "zh": "音乐术语索引",
      "en": "Music Terminology Index"
    },
    "canvas": {
      "width": 1440,
      "height": 744,
      "background": "linear-gradient(90deg, #EBE4E0 0%, #EBE4E0 34%, #FBF2EE 34%, #FBF2EE 100%)"
    },
    "updatedAt": "2026-12-20T05:45:00.000Z",
    "layers": [
      {
        "id": "terms_header",
        "name": "音乐术语标题",
        "kind": "text",
        "slot": "terms.header",
        "visible": true,
        "frame": {
          "x": 48,
          "y": 20,
          "w": 420,
          "h": 40,
          "zIndex": 18,
          "mobileOrder": 1
        },
        "style": {
          "fontSize": 24,
          "fontWeight": 500,
          "color": "#161412"
        },
        "content": {
          "zh": "音乐术语与跨作品比较",
          "en": "Music Terminology Index"
        }
      },
      {
        "id": "terms_cat_nav",
        "name": "术语分类与双语检索目录",
        "kind": "widget",
        "slot": "terms.categoryNav",
        "visible": true,
        "frame": {
          "x": 48,
          "y": 74,
          "w": 410,
          "h": 642,
          "zIndex": 18,
          "mobileOrder": 2
        },
        "style": {}
      },
      {
        "id": "terms_detail",
        "name": "词条详解、开放问题与关联谱例对比",
        "kind": "widget",
        "slot": "terms.termDetail",
        "visible": true,
        "frame": {
          "x": 528,
          "y": 36,
          "w": 864,
          "h": 680,
          "zIndex": 18,
          "mobileOrder": 3
        },
        "style": {
          "backgroundColor": "transparent",
          "padding": "12px 16px"
        }
      }
    ]
  },
  "stories": {
    "schemaVersion": "1.0",
    "pageId": "stories",
    "title": {
      "zh": "音乐小故事与漫画",
      "en": "Music Stories & Comics"
    },
    "canvas": {
      "width": 1440,
      "height": 744,
      "background": "linear-gradient(90deg, #EBE4E0 0%, #EBE4E0 32%, #FBF2EE 32%, #FBF2EE 100%)"
    },
    "updatedAt": "2026-12-20T05:45:00.000Z",
    "layers": [
      {
        "id": "stories_header",
        "name": "音乐小故事标题",
        "kind": "text",
        "slot": "stories.header",
        "visible": true,
        "frame": {
          "x": 48,
          "y": 20,
          "w": 390,
          "h": 40,
          "zIndex": 18,
          "mobileOrder": 1
        },
        "style": {
          "fontSize": 24,
          "fontWeight": 500,
          "color": "#161412"
        },
        "content": {
          "zh": "音乐小故事 · 漫画",
          "en": "Music Stories & Comics"
        }
      },
      {
        "id": "stories_sidebar",
        "name": "故事目录与主题筛选",
        "kind": "widget",
        "slot": "stories.listSidebar",
        "visible": true,
        "frame": {
          "x": 48,
          "y": 74,
          "w": 384,
          "h": 642,
          "zIndex": 18,
          "mobileOrder": 2
        },
        "style": {}
      },
      {
        "id": "stories_reader",
        "name": "单栏故事与纵向漫画阅读区",
        "kind": "widget",
        "slot": "stories.readerColumn",
        "visible": true,
        "frame": {
          "x": 500,
          "y": 32,
          "w": 892,
          "h": 684,
          "zIndex": 18,
          "mobileOrder": 3
        },
        "style": {
          "backgroundColor": "transparent",
          "padding": "12px 24px"
        }
      }
    ]
  },
  "about": {
    "schemaVersion": "1.0",
    "pageId": "about",
    "title": {
      "zh": "关于与辅导咨询",
      "en": "About & Tutoring"
    },
    "canvas": {
      "width": 1440,
      "height": 744,
      "background": "linear-gradient(90deg, #FBF2EE 0%, #FBF2EE 56%, #EBE4E0 56%, #EBE4E0 100%)"
    },
    "updatedAt": "2026-12-20T05:45:00.000Z",
    "layers": [
      {
        "id": "about_header",
        "name": "关于页标题",
        "kind": "text",
        "slot": "about.header",
        "visible": true,
        "frame": {
          "x": 48,
          "y": 22,
          "w": 520,
          "h": 42,
          "zIndex": 18,
          "mobileOrder": 1
        },
        "style": {
          "fontSize": 26,
          "fontWeight": 500,
          "color": "#161412"
        },
        "content": {
          "zh": "关于 sloth music 与教学咨询",
          "en": "About sloth music & Tutoring"
        }
      },
      {
        "id": "about_bio",
        "name": "作者简介、谱本来源与勘误栏",
        "kind": "widget",
        "slot": "about.bioColumn",
        "visible": true,
        "frame": {
          "x": 48,
          "y": 78,
          "w": 720,
          "h": 636,
          "zIndex": 18,
          "mobileOrder": 2
        },
        "style": {
          "backgroundColor": "transparent",
          "padding": "8px 14px 8px 0"
        }
      },
      {
        "id": "about_consult",
        "name": "辅导咨询表单卡片",
        "kind": "widget",
        "slot": "about.consultCard",
        "visible": true,
        "frame": {
          "x": 850,
          "y": 46,
          "w": 542,
          "h": 668,
          "zIndex": 18,
          "mobileOrder": 3
        },
        "style": {
          "backgroundColor": "#FBF2EE",
          "border": "1px solid #DDD3CC",
          "borderRadius": 6,
          "padding": "24px 28px"
        }
      }
    ]
  },
  "purchases": {
    "schemaVersion": "1.0",
    "pageId": "purchases",
    "title": {
      "zh": "已购资料与订单找回",
      "en": "Purchases & Order Recovery"
    },
    "canvas": {
      "width": 1440,
      "height": 744,
      "background": "linear-gradient(90deg, #EBE4E0 0%, #EBE4E0 36%, #FBF2EE 36%, #FBF2EE 100%)"
    },
    "updatedAt": "2026-12-20T05:45:00.000Z",
    "layers": [
      {
        "id": "pur_header",
        "name": "已购资料标题",
        "kind": "text",
        "slot": "purchases.header",
        "visible": true,
        "frame": {
          "x": 48,
          "y": 22,
          "w": 440,
          "h": 40,
          "zIndex": 18,
          "mobileOrder": 1
        },
        "style": {
          "fontSize": 24,
          "fontWeight": 500,
          "color": "#161412"
        },
        "content": {
          "zh": "已购资料与订单找回",
          "en": "Purchases & Order Recovery"
        }
      },
      {
        "id": "pur_lookup",
        "name": "邮箱验证找回与视角切换面板",
        "kind": "widget",
        "slot": "purchases.lookupBox",
        "visible": true,
        "frame": {
          "x": 48,
          "y": 78,
          "w": 436,
          "h": 636,
          "zIndex": 18,
          "mobileOrder": 2
        },
        "style": {
          "backgroundColor": "#FBF2EE",
          "border": "1px solid #DDD3CC",
          "borderRadius": 6,
          "padding": "22px"
        }
      },
      {
        "id": "pur_orders",
        "name": "订单状态、已购文件与下载列表",
        "kind": "widget",
        "slot": "purchases.ordersList",
        "visible": true,
        "frame": {
          "x": 556,
          "y": 38,
          "w": 836,
          "h": 676,
          "zIndex": 18,
          "mobileOrder": 3
        },
        "style": {
          "backgroundColor": "transparent",
          "padding": "8px 12px"
        }
      }
    ]
  }
};
