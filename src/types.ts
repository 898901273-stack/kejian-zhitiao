export type Tag = "water" | "hard" | "useful";
export type College = "yuanjing" | "dayuan";
export type Sort = "new" | "verified" | "contested";
export type VoteValue = "yes" | "no";

export interface Note {
  id: string;
  course: string;
  body: string;
  tag: Tag;
  college: College;
  isSeed: boolean;
  createdAt: string;
  yes: number;
  no: number;
  commentCount: number;
  myVote: VoteValue | null;
  status?: "visible" | "hidden";
}

export interface Comment {
  id: string;
  body: string;
  isSeed: boolean;
  createdAt: string;
  status?: "visible" | "hidden";
}

export interface Meta {
  notes: number;
  courses: number;
  votes: number;
  seedNotes: number;
  collegeCounts: Record<"all" | College, number>;
  topCourses: { course: string; count: number }[];
}

export interface NotesResponse {
  notes: Note[];
  total: number;
  hasMore: boolean;
  limit: number;
  offset: number;
}

export interface AdminCounts {
  total: number;
  visible: number;
  hidden: number;
  seeds: number;
}
