import React, { useMemo, useState } from 'react';
import { LayerRenderer, type SlotRenderMap } from '../components/LayerRenderer';
import { useData } from '../data/dataStore';
import { useI18n } from '../i18n/i18n';

export const PurchasesPage: React.FC = () => {
  const { data, verifiedEmail, setVerifiedEmail, confirmPendingOrder, reissueExpiredOrder } = useData();
  const { lang, t, formatFileLanguage } = useI18n();
  const [inputEmail, setInputEmail] = useState(verifiedEmail);
  const [showAll, setShowAll] = useState(true);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const visibleOrders = useMemo(() => {
    if (showAll) return data.orders;
    const target = verifiedEmail.trim().toLowerCase();
    return data.orders.filter((o) => o.email.toLowerCase() === target);
  }, [data.orders, showAll, verifiedEmail]);

  const slots: SlotRenderMap = {
    'purchases.header': ({ label, inlineStyle }) => (
      <div style={{ ...inlineStyle, width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>{label}</div>
    ),
    'purchases.lookupBox': ({ inlineStyle }) => (
      <div style={{ ...inlineStyle, width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3 className="sloth-analysis-h3" style={{ marginTop: 0 }}>
          {t('邮箱验证找回已购资料', 'Verify Email to Recover Purchases')}
        </h3>
        <p style={{ fontSize: 14, color: '#5A524B', margin: 0, lineHeight: 1.6 }}>
          {t(
            '输入下单邮箱验证后可查看订单状态、重新生成过期下载链接或刷新“正在确认付款”的订单。',
            'Enter your order email to check payment confirmation, refresh pending orders, or re-issue expired download links.',
          )}
        </p>
        <input
          type="email"
          className="sloth-input"
          value={inputEmail}
          onChange={(e) => setInputEmail(e.target.value)}
          placeholder="student@demo.slothmusic.org"
        />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="sloth-primary-btn"
            onClick={() => {
              setVerifiedEmail(inputEmail.trim());
              setShowAll(false);
              setActionMsg(t(`已验证邮箱 ${inputEmail.trim()}，以下展示对应订单。`, `Verified ${inputEmail.trim()}.`));
            }}
          >
            {t('验证并查询订单', 'Verify & Lookup')}
          </button>
          <button
            type="button"
            className="sloth-subtle-btn"
            onClick={() => setShowAll(true)}
          >
            {t('查看全部演示订单', 'Show All Demo Orders')}
          </button>
        </div>

        <div style={{ marginTop: 8, fontSize: 13, color: '#6B645E' }}>
          <div>{t('预置验收邮箱：', 'Demo emails:')}</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            {['student@demo.slothmusic.org', 'teacher@demo.slothmusic.org'].map((em) => (
              <button
                key={em}
                type="button"
                className="sloth-chip-btn"
                onClick={() => {
                  setInputEmail(em);
                  setVerifiedEmail(em);
                  setShowAll(false);
                }}
              >
                {em}
              </button>
            ))}
          </div>
        </div>

        {actionMsg && <div className="sloth-inline-feedback">{actionMsg}</div>}
      </div>
    ),
    'purchases.ordersList': ({ inlineStyle }) => (
      <div style={{ ...inlineStyle, width: '100%', height: '100%', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {visibleOrders.length === 0 ? (
          <div style={{ color: '#6B645E', padding: 16 }}>
            {t('该邮箱下暂无订单记录。', 'No orders found for this email.')}
          </div>
        ) : (
          visibleOrders.map((order) => (
            <div
              key={order.orderId}
              data-order-id={order.orderId}
              style={{
                border: '1px solid #E3D7CC',
                borderRadius: 8,
                padding: '16px 18px',
                background: '#FEFAF7',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <span style={{ fontSize: 12, color: '#6B645E', fontFamily: 'monospace' }}>{order.orderId}</span>
                  <span style={{ margin: '0 8px', color: '#C5B8AC' }}>|</span>
                  <span style={{ fontSize: 12, color: '#5A524B' }}>{order.email}</span>
                </div>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    padding: '3px 10px',
                    borderRadius: 999,
                    background:
                      order.status === 'paid'
                        ? '#DCFCE7'
                        : order.status === 'pending_confirmation'
                          ? '#FEF3C7'
                          : '#FEE2E2',
                    color:
                      order.status === 'paid'
                        ? '#166534'
                        : order.status === 'pending_confirmation'
                          ? '#92400E'
                          : '#991B1B',
                  }}
                >
                  {order.status === 'paid'
                    ? t('已购买 · 可下载', 'Paid · Ready')
                    : order.status === 'pending_confirmation'
                      ? t('正在确认付款', 'Confirming Payment')
                      : t('下载链接已过期', 'Download Link Expired')}
                </span>
              </div>

              <div style={{ fontSize: 18, fontWeight: 600, marginTop: 8 }}>
                {lang === 'zh' ? order.titleZh : order.titleEn}
              </div>
              <div style={{ fontSize: 13, color: '#5A524B', marginTop: 4 }}>
                {order.currency} {order.price} · v{order.version} · {formatFileLanguage(order.fileLanguage)} ·{' '}
                {(lang === 'zh' ? order.includedItemsZh : order.includedItemsEn).join(' / ')}
              </div>

              <div style={{ marginTop: 12, display: 'flex', gap: 10 }}>
                {order.status === 'paid' && (
                  <button
                    type="button"
                    className="sloth-primary-btn"
                    onClick={() =>
                      setActionMsg(
                        t(
                          `已核验订单 ${order.orderId} 权限，正在通过限时签名链接下载原件 (v${order.version})。`,
                          `Verified ${order.orderId}—downloading signed original asset (v${order.version}).`,
                        ),
                      )
                    }
                  >
                    {t('下载已购原件 ↓', 'Download File ↓')}
                  </button>
                )}
                {order.status === 'pending_confirmation' && (
                  <button
                    type="button"
                    className="sloth-subtle-btn"
                    onClick={() => {
                      confirmPendingOrder(order.orderId);
                      setActionMsg(t(`订单 ${order.orderId} 已核实付款并解锁下载！`, `Order ${order.orderId} confirmed and unlocked!`));
                    }}
                  >
                    {t('刷新订单状态（核实付款）', 'Refresh Order Status')}
                  </button>
                )}
                {order.status === 'link_expired' && (
                  <button
                    type="button"
                    className="sloth-subtle-btn"
                    onClick={() => {
                      reissueExpiredOrder(order.orderId);
                      setActionMsg(t(`已通过邮箱重验订单 ${order.orderId}，新下载链接已生成！`, `Re-verified ${order.orderId}—new download link issued!`));
                    }}
                  >
                    {t('重新验证邮箱并获取新链接', 'Re-verify & Re-issue Link')}
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    ),
  };

  return (
    <main className="sloth-page-shell">
      <LayerRenderer pageId="purchases" slots={slots} />
    </main>
  );
};
