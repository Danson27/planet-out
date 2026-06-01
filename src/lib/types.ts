export type Course = {
  id: string;
  user_id: string;
  name: string;
  professor: string | null;
  schedule: string | null;
  color: string;
  kind: "enrolled" | "tutoring";
  created_at: string;
};

export type Assignment = {
  id: string;
  user_id: string;
  course_id: string | null;
  title: string;
  description: string | null;
  due_date: string | null;
  priority: "low" | "medium" | "high";
  status: "todo" | "in_progress" | "completed";
  file_path: string | null;
  file_name: string | null;
  position: number;
  created_at: string;
};

export type MakeupLesson = {
  id: string;
  user_id: string;
  course_id: string | null;
  date_missed: string;
  topic: string;
  status: "pending" | "caught_up";
  notes: string | null;
  created_at: string;
};

export const COURSE_COLORS = [
  "#6366f1", "#06b6d4", "#10b981", "#f59e0b",
  "#ef4444", "#ec4899", "#8b5cf6", "#14b8a6",
];

export const PRIORITY_META = {
  low:    { label: "Low",    cls: "bg-muted text-muted-foreground" },
  medium: { label: "Medium", cls: "bg-primary/20 text-primary" },
  high:   { label: "High",   cls: "bg-destructive/20 text-destructive" },
} as const;

export const STATUS_META = {
  todo:        { label: "To-Do",       cls: "bg-muted text-muted-foreground" },
  in_progress: { label: "In Progress", cls: "bg-warning/20 text-warning" },
  completed:   { label: "Completed",   cls: "bg-success/20 text-success" },
} as const;

export function daysUntil(iso: string | null): number | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

export function dueColor(iso: string | null): string {
  const d = daysUntil(iso);
  if (d === null) return "text-muted-foreground";
  if (d < 0) return "text-destructive";
  if (d <= 2) return "text-destructive";
  if (d <= 7) return "text-warning";
  return "text-muted-foreground";
}
