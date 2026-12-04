"use client";

import Link from "next/link";
import {FormEvent, useCallback, useId, useState, useSyncExternalStore} from "react";
import {useRouter} from "next/navigation";
import {
  clearRecentSearches,
  getRecentSearchesServerSnapshot,
  readRecentSearches,
  saveRecentSearch,
  subscribeRecentSearches,
} from "@/lib/recent-searches";
import {PUBG_PLATFORMS, type PubgPlatform} from "@/lib/pubg/types";
import {Button, cn} from "@/components/ui";

const PLATFORM_LABEL: Record<PubgPlatform, string> = {
  steam: "Steam",
  kakao: "Kakao",
  xbox: "Xbox",
  psn: "PSN",
};

export function SearchForm() {
  const router = useRouter();
  const platformGroupId = useId();
  const [platform, setPlatform] = useState<PubgPlatform>("steam");
  const [name, setName] = useState("");
  const [error, setError] = useState(false);
  const recent = useSyncExternalStore(
    subscribeRecentSearches,
    readRecentSearches,
    getRecentSearchesServerSnapshot,
  );

  const onSubmit = useCallback(
    (event: FormEvent) => {
      event.preventDefault();
      const trimmed = name.trim();
      if (!trimmed) {
        setError(true);
        return;
      }
      setError(false);
      saveRecentSearch({ platform, name: trimmed });
      router.push(`/player/${platform}/${encodeURIComponent(trimmed)}`);
    },
    [name, platform, router],
  );

  return (
    <div className="flex flex-col gap-6">
      <fieldset className="min-w-0">
        <legend className="mb-2 text-xs font-medium text-fg-secondary">
          平台
        </legend>
        <div className="flex flex-wrap gap-2">
          {PUBG_PLATFORMS.map((item) => {
            const active = platform === item;
            return (
              <label
                key={item}
                className={cn(
                  "platform-option relative inline-flex h-9 min-w-16 cursor-pointer items-center justify-center rounded-lg border px-3 text-sm font-medium transition-colors",
                  active
                    ? "border-border-strong bg-surface-2 text-fg"
                    : "border-border bg-bg text-fg-secondary hover:bg-surface-hover hover:text-fg",
                )}
              >
                <input
                  type="radio"
                  name={platformGroupId}
                  value={item}
                  checked={active}
                  onChange={() => setPlatform(item)}
                  className="sr-only"
                />
                {PLATFORM_LABEL[item]}
              </label>
            );
          })}
        </div>
      </fieldset>

      <form onSubmit={onSubmit} className="flex flex-col gap-2" noValidate>
        <div className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div
            className={cn(
              "input-wrap flex h-[var(--control-h-lg)] items-center gap-2 rounded-lg border bg-bg px-4",
              "transition-[border-color,box-shadow] duration-150",
              "focus-within:border-accent focus-within:shadow-[var(--shadow-focus)]",
              error ? "border-danger focus-within:border-danger" : "border-border",
            )}
          >
            <svg
              className="h-4 w-4 shrink-0 text-muted"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden
            >
              <circle cx="7" cy="7" r="4.5" />
              <path d="M10.5 10.5L14 14" />
            </svg>
            <input
              id="home-nickname"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (e.target.value.trim()) setError(false);
              }}
              placeholder="输入玩家昵称"
              aria-label="玩家昵称"
              aria-invalid={error}
              aria-describedby="home-nickname-hint"
              autoComplete="off"
              className="h-full min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 text-base leading-none text-fg outline-none ring-0 placeholder:text-muted"
              autoFocus
            />
          </div>
          <Button
            type="submit"
            size="lg"
            className="h-[var(--control-h-lg)] w-full shrink-0 px-5 sm:w-auto"
          >
            查询
          </Button>
        </div>
        {error ? (
          <p id="home-nickname-hint" role="alert" className="text-xs leading-5 text-danger">请输入玩家昵称</p>
        ) : (
          <p id="home-nickname-hint" className="text-xs leading-5 text-muted">
            昵称区分大小写，需与所选平台一致；未找到时请核对平台和拼写
          </p>
        )}
      </form>

      {recent.length > 0 ? (
        <div className="flex flex-col gap-2">
          <div className="text-xs font-medium text-fg-secondary">
            最近搜索
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {recent.map((item) => (
              <Link
                key={`${item.platform}:${item.name}`}
                href={`/player/${item.platform}/${encodeURIComponent(item.name)}`}
                className="inline-flex min-h-8 items-center gap-2 rounded-md border border-border bg-bg px-3 py-1 text-xs text-fg-secondary transition-colors hover:bg-surface-hover hover:text-fg"
              >
                <span className="font-mono text-xs text-muted">
                  {PLATFORM_LABEL[item.platform]}
                </span>
                {item.name}
              </Link>
            ))}
            <button
              type="button"
              className="min-h-8 rounded-md px-2 text-xs text-muted transition-colors hover:text-fg"
              onClick={clearRecentSearches}
            >
              清除
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
