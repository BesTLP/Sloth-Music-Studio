import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  DesignTokens,
  LayoutHealthReport,
  PageLayoutDocument,
  PageLayoutId,
} from './layout.types';
import { DEFAULT_DESIGN_TOKENS, DEFAULT_LAYOUTS } from './defaultLayouts';
import { applyDesignTokensToRoot, validateAndHealLayout } from './layoutValidator';
import { PAGE_LAYOUT_IDS } from './slots';

const DRAFT_LAYOUT_PREFIX = 'sloth_studio_layout_draft_v1_';
const DRAFT_TOKENS_KEY = 'sloth_studio_tokens_draft_v1';
const GITHUB_CONFIG_KEY = 'sloth_studio_github_cfg_v1';

export interface GitHubPublishConfig {
  owner: string;
  repo: string;
  branch: string;
  token: string;
}

export interface SaveResult {
  channel: 'local-fs' | 'browser-draft' | 'github-api';
  ok: boolean;
  message: string;
}

interface LayoutContextValue {
  layouts: Record<PageLayoutId, PageLayoutDocument>;
  healthReports: Record<PageLayoutId, LayoutHealthReport>;
  tokens: DesignTokens;
  hasLocalDraft: Record<PageLayoutId, boolean>;
  localFsSupported: boolean;
  githubConfig: GitHubPublishConfig;
  setGitHubConfig: (cfg: GitHubPublishConfig) => void;
  updateLayoutInMemory: (pageId: PageLayoutId, doc: PageLayoutDocument) => void;
  saveLayout: (pageId: PageLayoutId, doc: PageLayoutDocument) => Promise<SaveResult>;
  resetLayoutToDefault: (pageId: PageLayoutId) => Promise<void>;
  updateTokens: (tokens: DesignTokens, persist?: boolean) => Promise<SaveResult>;
  publishToGitHub: (pagesToPush?: PageLayoutId[]) => Promise<SaveResult>;
  exportAllLayoutsJson: () => string;
}

const LayoutContext = createContext<LayoutContextValue | null>(null);

function safeReadJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function safeWriteJson(key: string, val: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota errors
  }
}

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export const LayoutProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [layouts, setLayouts] = useState<Record<PageLayoutId, PageLayoutDocument>>(() => {
    const init = {} as Record<PageLayoutId, PageLayoutDocument>;
    for (const id of PAGE_LAYOUT_IDS) {
      const draft = safeReadJson<PageLayoutDocument>(`${DRAFT_LAYOUT_PREFIX}${id}`);
      init[id] = validateAndHealLayout(id, draft ?? DEFAULT_LAYOUTS[id], DEFAULT_LAYOUTS[id]).document;
    }
    return init;
  });

  const [hasLocalDraft, setHasLocalDraft] = useState<Record<PageLayoutId, boolean>>(() => {
    const map = {} as Record<PageLayoutId, boolean>;
    for (const id of PAGE_LAYOUT_IDS) {
      map[id] = Boolean(safeReadJson(`${DRAFT_LAYOUT_PREFIX}${id}`));
    }
    return map;
  });

  const [tokens, setTokens] = useState<DesignTokens>(() => {
    const draft = safeReadJson<DesignTokens>(DRAFT_TOKENS_KEY);
    return draft ?? DEFAULT_DESIGN_TOKENS;
  });

  const [localFsSupported, setLocalFsSupported] = useState(false);

  const [githubConfig, setGitHubConfigState] = useState<GitHubPublishConfig>(() => {
    const saved = safeReadJson<GitHubPublishConfig>(GITHUB_CONFIG_KEY);
    return (
      saved ?? {
        owner: 'BesTLP',
        repo: 'Sloth-Music-Studio',
        branch: 'main',
        token: '',
      }
    );
  });

  const setGitHubConfig = useCallback((cfg: GitHubPublishConfig) => {
    setGitHubConfigState(cfg);
    safeWriteJson(GITHUB_CONFIG_KEY, cfg);
  }, []);

  // Apply design tokens as CSS variables whenever tokens change
  useEffect(() => {
    applyDesignTokensToRoot(tokens);
  }, [tokens]);

  // Probe local Vite FS middleware + hydrate live JSON files from public/layouts
  useEffect(() => {
    let cancelled = false;
    const base = import.meta.env.BASE_URL || '/';

    fetch('/__studio/capabilities')
      .then((r) => (r.ok ? r.json() : null))
      .then((cap) => {
        if (!cancelled && cap && cap.localWrite) {
          setLocalFsSupported(true);
        }
      })
      .catch(() => {
        // static mode
      });

    // Load live published tokens.json unless overridden by local draft
    if (!safeReadJson<DesignTokens>(DRAFT_TOKENS_KEY)) {
      fetch(`${base}layouts/tokens.json`, { cache: 'no-cache' })
        .then((r) => (r.ok ? r.json() : null))
        .then((remoteTokens) => {
          if (!cancelled && remoteTokens && remoteTokens.colors) {
            setTokens(remoteTokens as DesignTokens);
          }
        })
        .catch(() => {});
    }

    // Load live published layouts unless local draft overrides that specific page
    Promise.all(
      PAGE_LAYOUT_IDS.map(async (pageId) => {
        if (safeReadJson(`${DRAFT_LAYOUT_PREFIX}${pageId}`)) return null;
        try {
          const res = await fetch(`${base}layouts/${pageId}.layout.json`, { cache: 'no-cache' });
          if (!res.ok) return null;
          const json = await res.json();
          const healed = validateAndHealLayout(pageId, json, DEFAULT_LAYOUTS[pageId]);
          return { pageId, doc: healed.document };
        } catch {
          return null;
        }
      }),
    ).then((results) => {
      if (cancelled) return;
      setLayouts((prev) => {
        const next = { ...prev };
        for (const item of results) {
          if (item) next[item.pageId] = item.doc;
        }
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const healthReports = useMemo(() => {
    const reports = {} as Record<PageLayoutId, LayoutHealthReport>;
    for (const id of PAGE_LAYOUT_IDS) {
      reports[id] = validateAndHealLayout(id, layouts[id], DEFAULT_LAYOUTS[id]).report;
    }
    return reports;
  }, [layouts]);

  const updateLayoutInMemory = useCallback((pageId: PageLayoutId, doc: PageLayoutDocument) => {
    const healed = validateAndHealLayout(pageId, doc, DEFAULT_LAYOUTS[pageId]).document;
    setLayouts((prev) => ({ ...prev, [pageId]: healed }));
  }, []);

  const saveLayout = useCallback(
    async (pageId: PageLayoutId, doc: PageLayoutDocument): Promise<SaveResult> => {
      const stamped: PageLayoutDocument = {
        ...validateAndHealLayout(pageId, doc, DEFAULT_LAYOUTS[pageId]).document,
        updatedAt: new Date().toISOString(),
      };
      setLayouts((prev) => ({ ...prev, [pageId]: stamped }));

      if (localFsSupported) {
        try {
          const res = await fetch('/__studio/save-layout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pageId, document: stamped }),
          });
          if (res.ok) {
            // Clear browser draft so repo JSON remains single source of truth locally
            window.localStorage.removeItem(`${DRAFT_LAYOUT_PREFIX}${pageId}`);
            setHasLocalDraft((prev) => ({ ...prev, [pageId]: false }));
            return {
              channel: 'local-fs',
              ok: true,
              message: `已直接写入仓库文件 public/layouts/${pageId}.layout.json，前台已实时生效。`,
            };
          }
        } catch {
          // fallback to browser draft
        }
      }

      safeWriteJson(`${DRAFT_LAYOUT_PREFIX}${pageId}`, stamped);
      setHasLocalDraft((prev) => ({ ...prev, [pageId]: true }));
      return {
        channel: 'browser-draft',
        ok: true,
        message: `已保存到本地即时预览草稿（当前浏览器全站立即生效）；可导出 JSON 或连接 GitHub 直推发布。`,
      };
    },
    [localFsSupported],
  );

  const resetLayoutToDefault = useCallback(
    async (pageId: PageLayoutId) => {
      window.localStorage.removeItem(`${DRAFT_LAYOUT_PREFIX}${pageId}`);
      setHasLocalDraft((prev) => ({ ...prev, [pageId]: false }));
      const baseDoc = structuredClone(DEFAULT_LAYOUTS[pageId]);
      setLayouts((prev) => ({ ...prev, [pageId]: baseDoc }));
      if (localFsSupported) {
        await fetch('/__studio/save-layout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pageId, document: baseDoc }),
        }).catch(() => {});
      }
    },
    [localFsSupported],
  );

  const updateTokens = useCallback(
    async (nextTokens: DesignTokens, persist = true): Promise<SaveResult> => {
      const stamped = { ...nextTokens, updatedAt: new Date().toISOString() };
      setTokens(stamped);
      if (!persist) {
        return { channel: 'browser-draft', ok: true, message: '已预览全局样式变量' };
      }
      if (localFsSupported) {
        try {
          const res = await fetch('/__studio/save-tokens', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tokens: stamped }),
          });
          if (res.ok) {
            window.localStorage.removeItem(DRAFT_TOKENS_KEY);
            return {
              channel: 'local-fs',
              ok: true,
              message: '已直接写入仓库文件 public/layouts/tokens.json',
            };
          }
        } catch {
          // fallback
        }
      }
      safeWriteJson(DRAFT_TOKENS_KEY, stamped);
      return {
        channel: 'browser-draft',
        ok: true,
        message: '已保存全局样式 Token 至本地草稿并生效',
      };
    },
    [localFsSupported],
  );

  const publishToGitHub = useCallback(
    async (pagesToPush?: PageLayoutId[]): Promise<SaveResult> => {
      const { owner, repo, branch, token } = githubConfig;
      if (!token.trim()) {
        return {
          channel: 'github-api',
          ok: false,
          message: '请先填入具备 Contents: Read and Write 权限的 GitHub Fine-Grained Token。',
        };
      }
      const targetPages = pagesToPush ?? [...PAGE_LAYOUT_IDS];
      const headers = {
        Authorization: `Bearer ${token.trim()}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      };
      const apiBase = `https://api.github.com/repos/${owner}/${repo}`;

      try {
        // 1. Get HEAD commit & tree
        const refRes = await fetch(`${apiBase}/git/ref/heads/${branch}`, { headers });
        if (!refRes.ok) throw new Error(`读取分支失败 (${refRes.status})`);
        const refJson = (await refRes.json()) as { object: { sha: string } };
        const headSha = refJson.object.sha;

        const commitRes = await fetch(`${apiBase}/git/commits/${headSha}`, { headers });
        if (!commitRes.ok) throw new Error(`读取提交失败 (${commitRes.status})`);
        const commitJson = (await commitRes.json()) as { tree: { sha: string } };

        // 2. Create blobs for changed layouts + tokens
        const files: Array<{ path: string; content: string }> = [
          { path: 'public/layouts/tokens.json', content: `${JSON.stringify(tokens, null, 2)}\n` },
          ...targetPages.map((pid) => ({
            path: `public/layouts/${pid}.layout.json`,
            content: `${JSON.stringify(layouts[pid], null, 2)}\n`,
          })),
        ];

        const treeEntries = [];
        for (const f of files) {
          const blobRes = await fetch(`${apiBase}/git/blobs`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ content: toBase64Utf8(f.content), encoding: 'base64' }),
          });
          if (!blobRes.ok) throw new Error(`创建文件对象失败: ${f.path}`);
          const blobJson = (await blobRes.json()) as { sha: string };
          treeEntries.push({ path: f.path, mode: '100644', type: 'blob', sha: blobJson.sha });
        }

        // 3. Create tree + commit + fast-forward ref
        const newTreeRes = await fetch(`${apiBase}/git/trees`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ base_tree: commitJson.tree.sha, tree: treeEntries }),
        });
        if (!newTreeRes.ok) throw new Error('创建提交树失败');
        const newTreeJson = (await newTreeRes.json()) as { sha: string };

        const newCommitRes = await fetch(`${apiBase}/git/commits`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            message: `design(studio): update layout specs (${targetPages.join(', ')})`,
            tree: newTreeJson.sha,
            parents: [headSha],
          }),
        });
        if (!newCommitRes.ok) throw new Error('创建提交失败');
        const newCommitJson = (await newCommitRes.json()) as { sha: string };

        const updateRefRes = await fetch(`${apiBase}/git/refs/heads/${branch}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ sha: newCommitJson.sha }),
        });
        if (!updateRefRes.ok) throw new Error('更新分支指针失败');

        return {
          channel: 'github-api',
          ok: true,
          message: `已原子提交 ${files.length} 个布局文件至 ${owner}/${repo}@${branch}，GitHub Actions 将自动部署更新！`,
        };
      } catch (err) {
        return {
          channel: 'github-api',
          ok: false,
          message: err instanceof Error ? err.message : 'GitHub 推送失败',
        };
      }
    },
    [githubConfig, layouts, tokens],
  );

  const exportAllLayoutsJson = useCallback(() => {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        tokens,
        layouts,
      },
      null,
      2,
    );
  }, [layouts, tokens]);

  const value = useMemo<LayoutContextValue>(
    () => ({
      layouts,
      healthReports,
      tokens,
      hasLocalDraft,
      localFsSupported,
      githubConfig,
      setGitHubConfig,
      updateLayoutInMemory,
      saveLayout,
      resetLayoutToDefault,
      updateTokens,
      publishToGitHub,
      exportAllLayoutsJson,
    }),
    [
      layouts,
      healthReports,
      tokens,
      hasLocalDraft,
      localFsSupported,
      githubConfig,
      setGitHubConfig,
      updateLayoutInMemory,
      saveLayout,
      resetLayoutToDefault,
      updateTokens,
      publishToGitHub,
      exportAllLayoutsJson,
    ],
  );

  return <LayoutContext.Provider value={value}>{children}</LayoutContext.Provider>;
};

export function useLayouts(): LayoutContextValue {
  const ctx = useContext(LayoutContext);
  if (!ctx) throw new Error('useLayouts must be used inside LayoutProvider');
  return ctx;
}
