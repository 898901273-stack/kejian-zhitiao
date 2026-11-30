import type { College, Tag } from "./types";

export const COLLEGES: Record<
  College,
  { label: string; full: string; description: string }
> = {
  yuanjing: {
    label: "远景",
    full: "远景学院",
    description: "远景课程体系",
  },
  dayuan: {
    label: "大院",
    full: "大院",
    description: "大院课程体系",
  },
};

export const COLLEGE_FILTERS: Array<College | "all"> = ["all", "yuanjing", "dayuan"];

export const TAGS: Record<
  Tag,
  { label: string; short: string; description: string; color: string }
> = {
  water: {
    label: "水",
    short: "水",
    description: "轻松 / 给分好",
    color: "blue",
  },
  hard: {
    label: "硬",
    short: "硬",
    description: "作业多 / 要求高",
    color: "coral",
  },
  useful: {
    label: "有用",
    short: "有用",
    description: "真学到东西",
    color: "gold",
  },
};

export const SORTS = [
  { value: "new", label: "最新贴上" },
  { value: "verified", label: "最多人验证" },
  { value: "contested", label: "争议最大" },
] as const;

export function charCount(value: string): number {
  return [...value].length;
}

export function formatRelative(iso: string): string {
  const date = new Date(iso);
  const diff = Date.now() - date.getTime();
  if (!Number.isFinite(diff)) return "刚刚";
  if (diff < 60 * 1000) return "刚刚";
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)} 小时前`;
  if (diff < 7 * 24 * 60 * 60 * 1000) return `${Math.floor(diff / 86400000)} 天前`;
  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
  }).format(date);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("zh-CN").format(value);
}

export function yesPercent(note: { yes: number; no: number }): number | null {
  const total = note.yes + note.no;
  if (!total) return null;
  return Math.round((note.yes / total) * 100);
}

export function tiltFor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  const step = (Math.abs(hash) % 5) - 2;
  return `${(step * 0.16).toFixed(2)}deg`;
}
