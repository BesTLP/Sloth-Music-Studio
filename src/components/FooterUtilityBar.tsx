import React, { useEffect, useState } from 'react';
import { useData } from '../data/dataStore';
import type { ViewerRole } from '../data/types';
import { useI18n } from '../i18n/i18n';
import { useMotion } from '../motion/MotionContext';
import { useRouter } from '../router/RouterContext';

/**
 * Unobtrusive collapsible bottom-right editorial utility dock.
 * Keeps all 4 mockup pages 100% edge-to-edge full-bleed at 1440x812 with zero vertical scrollbar
 * or stage squeezing, while keeping About, Purchases, Admin CMS, Role Switcher, Dev 1 Studio,
 * and Dev 2 Motion Lab one click (or Ctrl+Shift+D) away from any page.
 */
export const FooterUtilityBar: React.FC = () => {
  const { route, navigate } = useRouter();
  const { viewerRole, setViewerRole } = useData();
  const { t } = useI18n();
  const { skinMode, setSkinMode } = useMotion();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (route.name === 'studio' || route.name === 'motion-lab') {
    return null;
  }

  const roles: Array<{ id: ViewerRole; zh: string; en: string }> = [
    { id: 'guest', zh: '访客', en: 'Guest' },
    { id: 'article_buyer', zh: '文章买家', en: 'Article' },
    { id: 'ppt_buyer', zh: '课件买家', en: 'PPT' },
  ];

  return (
    <div className="sloth-floating-dock-wrap">
      {open && (
        <div className="sloth-floating-dock-panel" role="region" aria-label="Workspace & Utility Menu">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontFamily: 'Georgia, serif', fontSize: 14, color: '#24201C' }}>
              sloth <em>music</em> · {t('站点工具与协作入口', 'Utilities & Workspaces')}
            </span>
            <button type="button" className="sloth-tiny-btn" onClick={() => setOpen(false)}>
              ✕
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            <button
              type="button"
              className={`sloth-chip-btn ${route.name === 'about' ? 'is-active' : ''}`}
              onClick={() => {
                setOpen(false);
                navigate({ name: 'about' });
              }}
            >
              {t('关于与咨询 About', 'About & Tutoring')}
            </button>
            <button
              type="button"
              className={`sloth-chip-btn ${route.name === 'purchases' ? 'is-active' : ''}`}
              onClick={() => {
                setOpen(false);
                navigate({ name: 'purchases' });
              }}
            >
              {t('已购资料 Purchases', 'Purchases')}
            </button>
            <button
              type="button"
              className={`sloth-chip-btn ${route.name === 'admin' ? 'is-active' : ''}`}
              onClick={() => {
                setOpen(false);
                navigate({ name: 'admin' });
              }}
            >
              {t('站长后台 CMS', 'Admin CMS')}
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', paddingTop: 8, borderTop: '1px solid #E5DBD2' }}>
            <div className="sloth-role-switcher" title={t('切换前台访问视角验收权限隔离', 'Preview access roles')}>
              {roles.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={viewerRole === r.id ? 'is-active' : ''}
                  onClick={() => setViewerRole(r.id)}
                >
                  {t(r.zh, r.en)}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="sloth-workspace-pill is-dev1"
              onClick={() => {
                setOpen(false);
                navigate({ name: 'studio' });
              }}
            >
              🎨 {t('开发1·设计台', 'Dev 1 Studio')}
            </button>

            <button
              type="button"
              className="sloth-workspace-pill is-dev2"
              onClick={() => {
                setOpen(false);
                navigate({ name: 'motion-lab' });
              }}
            >
              ⚡ {t('开发2·动效台', 'Dev 2 Motion Lab')}
            </button>

            {skinMode === 'wireframe' && (
              <button type="button" className="sloth-chip-btn" onClick={() => setSkinMode('live')}>
                {t('退出骨架', 'Live Skin')}
              </button>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        className="sloth-floating-dock-trigger"
        data-testid="utility-dock-trigger"
        onClick={() => setOpen((v) => !v)}
        title={t('展开关于 / 已购资料 / 后台 CMS / 开发1设计台 / 开发2动效验收台 (Ctrl+Shift+D)', 'Utilities, Admin CMS, Dev 1 Studio & Dev 2 Motion Lab (Ctrl+Shift+D)')}
        aria-label="Open utilities and workspace menu"
      >
        {open ? '✕' : '⋯'}
      </button>
    </div>
  );
};
