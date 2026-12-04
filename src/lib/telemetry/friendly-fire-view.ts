import {BizError} from "@/lib/errors";
import type {PubgPlatform} from "@/lib/pubg/types";
import {getMatchFriendlyFire} from "@/lib/telemetry/friendly-fire";
import type {TelemetryFriendlyFireEvent} from "@/lib/telemetry/types";

export type FriendlyFireMetrics = {
  damage: number;
  damageEvents: number;
  knocks: number;
  kills: number;
  finishes: number;
};

export type FriendlyFireView = {
  status: string;
  errorMessage: string | null;
  dealt: FriendlyFireMetrics | null;
  received: FriendlyFireMetrics | null;
  totalEvents: number | null;
  events: (TelemetryFriendlyFireEvent & {weaponLabel: string | null})[];
  hasMore: boolean;
  offset: number;
  limit: number;
};

const STATUS_MESSAGES: Record<string, string> = {
  none: "遥测尚未解析，无法判断是否发生友伤",
  pending: "遥测正在处理中，请稍后重试",
  outdated: "遥测缓存需要升级解析，暂时无法判断是否发生友伤",
  expired: "遥测已过期且无可用缓存，无法判断是否发生友伤",
  failed: "遥测不可用，请重试解析",
};

function zeroMetrics(): FriendlyFireMetrics {
  return {damage: 0, damageEvents: 0, knocks: 0, kills: 0, finishes: 0};
}

function safeMetrics(metrics: FriendlyFireMetrics): FriendlyFireMetrics {
  const {damage, damageEvents, knocks, kills, finishes} = metrics;
  return {damage, damageEvents, knocks, kills, finishes};
}

export async function getFriendlyFireView(
  platform: PubgPlatform,
  matchId: string,
  accountId: string,
  {autoParse = false, offset = 0, limit = 100}: {
    autoParse?: boolean;
    offset?: number;
    limit?: number;
  } = {},
): Promise<FriendlyFireView> {
  const account = accountId.trim();
  if (!account) throw new BizError("accountId 不能为空");
  if (!Number.isInteger(limit) || limit < 1 || limit > 500 || !Number.isInteger(offset) || offset < 0) {
    throw new BizError("limit 须为 1–500 的整数，offset 须为非负整数");
  }
  const result = await getMatchFriendlyFire(platform, matchId, {
    accountId: account, autoParse, offset, limit,
  });
  const ready = result.status === "ready";
  // 底层先验证玩家存在；ready 且未参与友伤才可补零，不可用状态必须保留 null。
  const player = result.players.find((row) => row.accountId === account);
  return {
    status: result.status,
    errorMessage: ready ? null : STATUS_MESSAGES[result.status] ?? "友伤数据暂时不可用",
    dealt: ready ? player ? safeMetrics(player.dealt) : zeroMetrics() : null,
    received: ready ? player ? safeMetrics(player.received) : zeroMetrics() : null,
    totalEvents: result.totalEvents,
    events: result.events.map((event) => ({
      id: event.id,
      sourceEventId: event.sourceEventId,
      t: event.t,
      timestamp: event.timestamp,
      type: event.type,
      attacker: {accountId: event.attacker.accountId, name: event.attacker.name, teamId: event.attacker.teamId},
      victim: {accountId: event.victim.accountId, name: event.victim.name, teamId: event.victim.teamId},
      evidence: event.evidence,
      damage: event.damage,
      weaponId: event.weaponId,
      weaponLabel: event.weaponLabel,
      damageTypeCategory: event.damageTypeCategory,
      damageReason: event.damageReason,
      attackId: event.attackId,
      dbnoId: event.dbnoId,
      teamKillersAccountIds: event.teamKillersAccountIds,
    })),
    hasMore: result.hasMore,
    offset: result.offset,
    limit: result.limit,
  };
}

export async function getCachedFriendlyFireViews(
  platform: PubgPlatform,
  matchIds: string[],
  accountId: string,
): Promise<Record<string, FriendlyFireView>> {
  const views: Record<string, FriendlyFireView> = Object.create(null);
  for (const matchId of matchIds) {
    try {
      const view = await getFriendlyFireView(platform, matchId, accountId, {autoParse: false, limit: 1});
      views[matchId] = {...view, events: []};
    } catch (error) {
      views[matchId] = {
        status: "unavailable",
        errorMessage: error instanceof BizError && error.code === 40401
          ? "本场遥测中未找到指定玩家" : "友伤数据暂时不可用",
        dealt: null,
        received: null,
        totalEvents: null,
        events: [],
        hasMore: false,
        offset: 0,
        limit: 1,
      };
    }
  }
  return views;
}
