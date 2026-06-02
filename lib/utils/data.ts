import { createServerClient } from "../supabase/server";
import {
  resolveBlock,
  formatEasternTime,
  formatEasternDate,
  humanDuration,
  blockKey,
  blockLabel,
  SHIFT_LENGTH_MIN,
  type ShiftStatus,
  type Period,
  easternParts,
} from "./time";

export interface DBBlock {
  id: string;
  key: string;
  title: string;
  day_of_week: number;
  period: Period;
  label: string;
  nickname: string | null;
  accent: string;
  start_minute: number;
  end_minute: number;
}

export interface DBResponsibility {
  id: string;
  block_key: string;
  title: string;
  start_minute: number | null;
  end_minute: number | null;
  notes: string | null;
  created_at: string;
}

export interface DBTaskLog {
  id: string;
  block_key: string;
  task_name: string;
  duration_minutes: number;
  logged_at: string;
  shift_status: ShiftStatus;
  source: string;
  created_at: string;
}

export interface BlockWithRel extends DBBlock {
  responsibilities: DBResponsibility[];
  logs?: DBTaskLog[];
}

export function serializeBlock(block: BlockWithRel) {
  return {
    id: block.id,
    key: block.key,
    dayOfWeek: block.day_of_week,
    period: block.period,
    label: block.label,
    title: block.title,
    nickname: block.nickname,
    accent: block.accent,
    shift: {
      startMinute: block.start_minute,
      endMinute: block.end_minute,
    },
    responsibilities: (block.responsibilities || [])
      .slice()
      .sort((a, b) => (a.start_minute ?? 9999) - (b.start_minute ?? 9999))
      .map(serializeResponsibility),
  };
}

export function serializeResponsibility(r: DBResponsibility) {
  return {
    id: r.id,
    blockKey: r.block_key,
    title: r.title,
    startMinute: r.start_minute,
    endMinute: r.end_minute,
    notes: r.notes,
  };
}

export function serializeLog(log: DBTaskLog, block?: DBBlock) {
  const occurredDate = new Date(log.logged_at);
  return {
    id: log.id,
    blockKey: log.block_key,
    blockLabel: block?.title || log.block_key,
    taskName: log.task_name,
    occurredAt: log.logged_at,
    occurredAtLabel: `${formatEasternDate(occurredDate)}, ${formatEasternTime(occurredDate)}`,
    durationMinutes: log.duration_minutes,
    durationLabel: humanDuration(log.duration_minutes),
    shiftStatus: log.shift_status,
    source: log.source,
    narrative: block ? narrate(log, block) : undefined,
    createdAt: log.created_at,
  };
}

/** Generates: "Monday Evening Lionel cleaned the car at 5:30pm, took him 10 minutes." */
export function narrate(log: DBTaskLog, block: DBBlock): string {
  const time = formatEasternTime(new Date(log.logged_at));
  const dur = log.duration_minutes;
  // Crucial phrasing from user prompt: "Monday Evening Lionel cleaned the car at 5:30pm, took him 10 minutes."
  return `${block.title} ${log.task_name.trim()} at ${time}, took him ${dur} minutes.`;
}

// ---------- Blocks ----------

export async function getAllBlocks(): Promise<BlockWithRel[]> {
  const supabase = createServerClient();

  const { data: blocks, error: blocksError } = await supabase
    .from("lionel_blocks")
    .select("*")
    .order("day_of_week", { ascending: true })
    .order("period", { ascending: true });

  if (blocksError) {
    console.error("Error fetching blocks:", blocksError);
    return [];
  }

  const { data: responsibilities, error: respError } = await supabase
    .from("responsibilities")
    .select("*");

  if (respError) {
    console.error("Error fetching responsibilities:", respError);
    return blocks.map((b) => ({ ...b, responsibilities: [] }));
  }

  return blocks.map((b) => ({
    ...b,
    responsibilities: responsibilities.filter((r) => r.block_key === b.key),
  }));
}

export async function getBlockByKey(key: string): Promise<BlockWithRel | null> {
  const supabase = createServerClient();

  const { data: block, error: blockError } = await supabase
    .from("lionel_blocks")
    .select("*")
    .eq("key", key)
    .single();

  if (blockError || !block) {
    console.error(`Error fetching block ${key}:`, blockError);
    return null;
  }

  const { data: responsibilities, error: respError } = await supabase
    .from("responsibilities")
    .select("*")
    .eq("block_key", key);

  return {
    ...block,
    responsibilities: responsibilities || [],
  };
}

export interface CurrentContext {
  now: string;
  nowLabel: string;
  status: ShiftStatus;
  asleep: boolean;
  block: ReturnType<typeof serializeBlock>;
  /** Responsibilities happening around now (within the shift). */
  activeResponsibilities: ReturnType<typeof serializeResponsibility>[];
  /** The next upcoming responsibility today, if any. */
  nextResponsibility: ReturnType<typeof serializeResponsibility> | null;
}

/** Resolve "which Lionel is on right now" plus their responsibilities + status. */
export async function getCurrentContext(
  reference: Date = new Date()
): Promise<CurrentContext> {
  const resolved = resolveBlock(reference);
  const block = await getBlockByKey(resolved.key);
  if (!block) {
    throw new Error(
      `Block ${resolved.key} not found. Did you run the SQL seed script?`
    );
  }

  const parts = easternParts(reference);
  const nowMin = parts.minuteOfDay;

  const sorted = block.responsibilities
    .slice()
    .sort((a, b) => (a.start_minute ?? 9999) - (b.start_minute ?? 9999));

  const active = sorted.filter((r) => {
    if (r.start_minute == null) return false;
    const end = r.end_minute ?? r.start_minute + 60;
    return nowMin >= r.start_minute && nowMin < end;
  });

  const next =
    sorted.find((r) => r.start_minute != null && r.start_minute > nowMin) ?? null;

  return {
    now: reference.toISOString(),
    nowLabel: `${formatEasternDate(reference)}, ${formatEasternTime(reference)}`,
    status: resolved.status,
    asleep: resolved.status === "sleep" || resolved.status === "nap",
    block: serializeBlock(block),
    activeResponsibilities: active.map(serializeResponsibility),
    nextResponsibility: next ? serializeResponsibility(next) : null,
  };
}

// ---------- Logs ----------

export interface CreateLogInput {
  task_name: string;
  occurredAt?: Date;
  duration_minutes: number;
  source?: string;
}

export async function createLog(input: CreateLogInput) {
  const occurredAt = input.occurredAt ?? new Date();
  const resolved = resolveBlock(occurredAt);
  const block = await getBlockByKey(resolved.key);
  if (!block) {
    throw new Error(
      `Block ${resolved.key} not found. Did you run the SQL seed script?`
    );
  }

  const supabase = createServerClient();
  const { data: log, error } = await supabase
    .from("task_logs")
    .insert({
      block_key: block.key,
      task_name: input.task_name.trim(),
      logged_at: occurredAt.toISOString(),
      duration_minutes: input.duration_minutes,
      source: input.source ?? "agent",
      shift_status: resolved.status,
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return { log: log as DBTaskLog, block: block as DBBlock, narrative: narrate(log as DBTaskLog, block as DBBlock) };
}

export interface LogQuery {
  blockKey?: string;
  from?: Date;
  to?: Date;
  limit?: number;
}

export async function getLogs(query: LogQuery = {}) {
  const supabase = createServerClient();
  let builder = supabase
    .from("task_logs")
    .select("*, lionel_blocks(*)");

  if (query.blockKey) {
    builder = builder.eq("block_key", query.blockKey);
  }
  if (query.from) {
    builder = builder.gte("logged_at", query.from.toISOString());
  }
  if (query.to) {
    builder = builder.lte("logged_at", query.to.toISOString());
  }

  const { data, error } = await builder
    .order("logged_at", { ascending: false })
    .limit(query.limit ?? 100);

  if (error) {
    console.error("Error fetching logs:", error);
    return [];
  }

  return (data || []).map((row) => {
    const { lionel_blocks, ...log } = row;
    return {
      log: log as DBTaskLog,
      block: lionel_blocks as DBBlock,
    };
  });
}

// ---------- Reporting ----------

export interface BlockReport {
  id: string;
  key: string;
  label: string;
  title: string;
  nickname: string | null;
  period: string;
  dayOfWeek: number;
  accent: string;
  activityCount: number;
  trackedMinutes: number;
  committedMinutes: number;
  /** committed + tracked, vs the 8-hour shift. 0..1+ */
  loadRatio: number;
  shiftMinutes: number;
  isBusiest?: boolean;
  isFreest?: boolean;
}

export interface ReportSummary {
  range: { from: string | null; to: string | null };
  totals: {
    activityCount: number;
    trackedMinutes: number;
  };
  blocks: BlockReport[];
  busiest: BlockReport | null;
  freest: BlockReport | null;
}

export async function getReportSummary(
  from?: Date,
  to?: Date
): Promise<ReportSummary> {
  const blocks = await getAllBlocks();
  const supabase = createServerClient();

  let builder = supabase
    .from("task_logs")
    .select("block_key, duration_minutes, logged_at");

  if (from) {
    builder = builder.gte("logged_at", from.toISOString());
  }
  if (to) {
    builder = builder.lte("logged_at", to.toISOString());
  }

  const { data: logs, error } = await builder;
  if (error) {
    console.error("Error fetching report logs:", error);
  }

  const byBlock = new Map<string, { count: number; minutes: number }>();
  for (const l of (logs || [])) {
    const cur = byBlock.get(l.block_key) ?? { count: 0, minutes: 0 };
    cur.count += 1;
    cur.minutes += l.duration_minutes ?? 0;
    byBlock.set(l.block_key, cur);
  }

  const blockReports: BlockReport[] = blocks.map((b) => {
    const agg = byBlock.get(b.key) ?? { count: 0, minutes: 0 };
    const committed = b.responsibilities.reduce((sum, r) => {
      if (r.start_minute == null || r.end_minute == null) {
        // If not specified, default to 60 minutes
        return sum + (r.start_minute != null ? 60 : 0);
      }
      return sum + Math.max(0, r.end_minute - r.start_minute);
    }, 0);
    const shiftMinutes = SHIFT_LENGTH_MIN;
    const loadRatio = (committed + agg.minutes) / shiftMinutes;
    return {
      id: b.id,
      key: b.key,
      label: b.label,
      title: b.title,
      nickname: b.nickname,
      period: b.period,
      dayOfWeek: b.day_of_week,
      accent: b.accent,
      activityCount: agg.count,
      trackedMinutes: agg.minutes,
      committedMinutes: committed,
      loadRatio,
      shiftMinutes,
    };
  });

  // Calculate busiest & freest blocks based on active load ratio
  // Busiest: block with the highest load ratio
  // Freest: block with the lowest load ratio
  let busiest: BlockReport | null = null;
  let freest: BlockReport | null = null;

  if (blockReports.length > 0) {
    busiest = blockReports.reduce((a, b) => (b.loadRatio > a.loadRatio ? b : a));
    freest = blockReports.reduce((a, b) => (b.loadRatio < a.loadRatio ? b : a));
  }

  return {
    range: { from: from?.toISOString() ?? null, to: to?.toISOString() ?? null },
    totals: {
      activityCount: (logs || []).length,
      trackedMinutes: (logs || []).reduce((s, l) => s + (l.duration_minutes ?? 0), 0),
    },
    blocks: blockReports,
    busiest,
    freest,
  };
}
