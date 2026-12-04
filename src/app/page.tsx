import {SearchForm} from "@/components/search-form";
import {AppTopbar} from "@/components/ui";

const FEATURES = [
  {
    title: "赛季概览",
    desc: "查看 KD、胜率、Top 10 率与样本量，结合近期趋势判断状态变化。",
    icon: (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <path d="M2 12V6h4v6M7 12V3h4v9M12 12V8h2v4" />
      </svg>
    ),
  },
  {
    title: "对局复盘",
    desc: "结合对局数据与可解释标签，梳理失分环节和可执行的改进建议。",
    icon: (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <path d="M3 3h10v10H3z" />
        <path d="M5 8h6M5 11h4" />
      </svg>
    ),
  },
  {
    title: "2D 回放",
    desc: "沿时间轴回看移动路径、交火与安全区变化，复盘小队配合和转移决策。",
    icon: (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <circle cx="8" cy="8" r="5.5" />
        <path d="M6.5 5.5l5 2.5-5 2.5z" />
      </svg>
    ),
  },
] as const;

export default function HomePage() {
  return (
    <div className="flex min-h-full flex-col">
      <AppTopbar subtitle="玩家查询" />

      <main className="flex flex-1 flex-col items-center px-4 pb-[max(3rem,var(--safe-bottom))] pt-10 sm:px-6 md:px-8 md:pt-16">
        <section className="mb-8 flex w-full max-w-[44rem] flex-col items-center gap-4 text-center">
          <p className="font-mono text-xs text-muted">PUBG Review · 对局复盘</p>
          <h1 className="m-0 text-[clamp(1.75rem,3vw,2.25rem)] font-medium leading-tight">
            PUBG 复盘分析台
          </h1>
          <p className="m-0 max-w-[36rem] text-base leading-relaxed text-fg-secondary">
            从战绩到每一场对局，找到值得改进的环节
          </p>
        </section>

        <section
          aria-label="查询玩家战绩"
          className="w-full max-w-[44rem] rounded-xl border border-border-strong bg-surface p-4 sm:p-6"
        >
          <SearchForm />
        </section>

        <section
          className="mt-12 grid w-full max-w-[56rem] gap-6 md:grid-cols-3 md:gap-8"
          aria-label="复盘功能"
        >
          {FEATURES.map((f) => (
            <article key={f.title} className="flex min-h-full flex-col gap-3 border-t border-border pt-5">
              <div className="flex items-center gap-2">
                <span className="grid h-4 w-4 shrink-0 place-items-center text-muted [&_svg]:h-4 [&_svg]:w-4">
                  {f.icon}
                </span>
                <h2 className="m-0 text-sm font-medium">{f.title}</h2>
              </div>
              <p className="m-0 text-sm leading-relaxed text-fg-secondary">{f.desc}</p>
            </article>
          ))}
        </section>

        <p className="mt-12 text-center text-xs leading-relaxed text-muted">
          数据来自 PUBG 官方 API · 仅用于个人查询与复盘分析
        </p>
      </main>
    </div>
  );
}
