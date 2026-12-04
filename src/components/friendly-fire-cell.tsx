"use client";

import {useId, useRef, useState} from "react";
import {formatDuration, formatNumber} from "@/lib/format";
import type {FriendlyFireView} from "@/lib/telemetry/friendly-fire-view";

const STATUS_LABELS: Record<string, string> = {
  none: "未解析", pending: "解析中", outdated: "需更新解析", failed: "解析失败",
  expired: "遥测已过期", unavailable: "暂不可用",
};
const EVENT_LABELS = {damage: "伤害", knock: "击倒", kill: "归属击杀", finish: "终结"};

type Metrics = NonNullable<FriendlyFireView["dealt"]>;

function metricsText(metrics: Metrics) {
  return [
    `${formatNumber(metrics.damage, 2)} 伤害`,
    ...(metrics.knocks ? [`${metrics.knocks} 击倒`] : []),
    ...(metrics.kills ? [`${metrics.kills} 归属击杀`] : []),
    ...(metrics.finishes ? [`${metrics.finishes} 终结`] : []),
  ].join(" · ");
}

export function FriendlyFireCell({matchId, platform, accountId, initial}: {
  matchId: string;
  platform: string;
  accountId: string;
  initial: FriendlyFireView;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const fetching = useRef(false);
  const titleId = useId();
  const [view, setView] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const ready = view.status === "ready";
  const hasEvents = ready && (view.totalEvents ?? 0) > 0;

  async function load(parse = false, offset = 0) {
    if (fetching.current) return;
    fetching.current = true;
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({platform, accountId, offset: String(offset), limit: "50"});
      const response = await fetch(`/api/v1/matches/${encodeURIComponent(matchId)}/friendly-fire?${query}`, {
        method: parse ? "POST" : "GET", cache: "no-store",
      });
      const body: {code: number; message: string; data: FriendlyFireView | null} = await response.json();
      if (!response.ok || body.code !== 0 || !body.data) throw new Error(body.message || "友伤查询失败");
      setView(body.data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "友伤查询失败，请重试");
    } finally {
      fetching.current = false;
      setLoading(false);
    }
  }

  function open() {
    dialog.current?.showModal();
    void load();
  }

  return (
    <>
      <button type="button" onClick={open} aria-haspopup="dialog"
        aria-label={`查看本场友伤${hasEvents ? "记录" : "状态"}`}
        className="rounded-md text-left text-xs leading-5 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
        {ready && view.dealt && view.received ? (
          hasEvents ? <span className="block text-fg-secondary">
            <span className="block" title={metricsText(view.dealt)}>造成 {metricsText(view.dealt)}</span>
            <span className="block" title={metricsText(view.received)}>承受 {metricsText(view.received)}</span>
          </span> : <span className="text-muted">无友伤记录</span>
        ) : <span className="text-muted">{STATUS_LABELS[view.status] ?? "暂不可用"}</span>}
      </button>
      <dialog ref={dialog} aria-labelledby={titleId}
        className="fixed inset-0 m-auto max-h-[85dvh] w-[min(52rem,calc(100vw-2rem))] overflow-y-auto whitespace-normal rounded-xl border border-border-strong bg-surface p-5 text-sm text-fg shadow-[var(--shadow-lg)] backdrop:bg-black/60 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-lg font-medium">本场友伤</h2>
          <button type="button" onClick={() => dialog.current?.close()} autoFocus
            className="rounded-lg border border-border px-3 py-1.5 text-xs hover:bg-surface-hover">关闭</button>
        </div>
        <p className="mt-2 text-xs leading-5 text-muted">仅统计当前玩家造成或承受的队内伤害事实，不判断是否故意。归属击杀与终结分别统计，不可相加作为死亡人数。</p>
        <div aria-live="polite" aria-busy={loading} className="mt-5 space-y-4">
          {error ? <p role="alert" className="text-danger">{error}</p> : null}
          {ready && view.dealt && view.received ? <>
            <dl className="grid gap-3 rounded-lg border border-border p-4 sm:grid-cols-2">
              <div><dt className="text-xs text-muted">造成友伤</dt><dd className="mt-1">{metricsText(view.dealt)}</dd></div>
              <div><dt className="text-xs text-muted">承受友伤</dt><dd className="mt-1">{metricsText(view.received)}</dd></div>
            </dl>
            {!hasEvents ? <p className="text-fg-secondary">已解析遥测，未发现当前玩家的友伤记录。</p> : <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-xs tabular-nums">
                  <thead className="text-muted"><tr>
                    {["时间", "攻击者 → 受害者", "事件", "武器", "伤害"].map(label => <th key={label} className="px-2 py-2 font-medium">{label}</th>)}
                  </tr></thead>
                  <tbody>{view.events.map(event => <tr key={event.id} className="border-t border-border">
                    <td className="px-2 py-2">{formatDuration(event.t)}</td>
                    <td className="px-2 py-2"><span className="break-all">{event.attacker.name || event.attacker.accountId}</span> → <span className="break-all">{event.victim.name || event.victim.accountId}</span></td>
                    <td className="px-2 py-2">{EVENT_LABELS[event.type]}</td>
                    <td className="px-2 py-2">{event.weaponLabel ?? "—"}</td>
                    <td className="px-2 py-2">{event.damage == null ? "—" : formatNumber(event.damage, 2)}</td>
                  </tr>)}</tbody>
                </table>
              </div>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-muted">共 {view.totalEvents} 条事件</span>
                <div className="flex gap-3">
                  <button type="button" disabled={loading || view.offset === 0} onClick={() => void load(false, Math.max(0, view.offset - view.limit))} className="rounded px-2 py-1 hover:bg-surface-hover disabled:opacity-40">上一页</button>
                  <button type="button" disabled={loading || !view.hasMore} onClick={() => void load(false, view.offset + view.limit)} className="rounded px-2 py-1 hover:bg-surface-hover disabled:opacity-40">下一页</button>
                </div>
              </div>
            </>}
          </> : <div className="space-y-2">
            <p>{STATUS_LABELS[view.status] ?? "暂不可用"}</p>
            <p className="text-xs leading-5 text-muted">{view.errorMessage || "尚无可用遥测，无法判断本场是否发生友伤。"}</p>
            <p className="text-xs leading-5 text-muted">解析仅针对本场，可能需要下载遥测；不会批量查询其他对局。</p>
          </div>}
          <div className="flex items-center gap-3">
            {!ready && view.status !== "expired" ? <button type="button" disabled={loading} onClick={() => void load(true)}
              className="rounded-lg border border-accent-border bg-accent-muted px-3 py-2 text-xs text-accent disabled:opacity-50">{loading ? "处理中…" : "解析本场并查询"}</button> : null}
            <button type="button" disabled={loading} onClick={() => void load()} className="rounded-lg border border-border px-3 py-2 text-xs disabled:opacity-50">{loading ? "查询中…" : "刷新缓存结果"}</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
