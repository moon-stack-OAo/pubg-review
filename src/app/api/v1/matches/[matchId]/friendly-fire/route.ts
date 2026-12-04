import {fail, ok} from "@/lib/api-response";
import {accountIdSchema, matchIdSchema, parseOrThrow, platformSchema} from "@/lib/api-schemas";
import {getFriendlyFireView} from "@/lib/telemetry/friendly-fire-view";
import {z} from "zod";

type RouteContext = {
  params: Promise<{matchId: string}>;
};

const querySchema = z.object({
  platform: platformSchema,
  accountId: accountIdSchema,
  offset: z.coerce.number().int("offset 须为非负整数").min(0, "offset 须为非负整数").optional(),
  limit: z.coerce.number().int("limit 须为 1–500 的整数").min(1, "limit 须为 1–500 的整数")
    .max(500, "limit 须为 1–500 的整数").optional(),
});

async function respond(request: Request, context: RouteContext, autoParse: boolean) {
  try {
    const {matchId: rawMatchId} = await context.params;
    const matchId = parseOrThrow(matchIdSchema, rawMatchId);
    const {searchParams} = new URL(request.url);
    const paginationValue = (key: string) => {
      const value = searchParams.get(key);
      return value === null ? undefined : value.trim() || Number.NaN;
    };
    const {platform, accountId, offset, limit} = parseOrThrow(querySchema, {
      platform: searchParams.get("platform")?.trim() ?? "",
      accountId: searchParams.get("accountId")?.trim() ?? "",
      offset: paginationValue("offset"),
      limit: paginationValue("limit"),
    });
    const data = await getFriendlyFireView(platform, matchId, accountId, {autoParse, offset, limit});
    return ok(data, {telemetryStatus: data.status});
  } catch (error) {
    return fail(error);
  }
}

export async function GET(request: Request, context: RouteContext) {
  return respond(request, context, false);
}

export async function POST(request: Request, context: RouteContext) {
  return respond(request, context, true);
}
