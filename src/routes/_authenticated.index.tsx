import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  type Assignment, type Course, type MakeupLesson,
  daysUntil, dueColor, PRIORITY_META,
} from "@/lib/types";
import {
  AlertCircle, BookOpen, CheckCircle2, Clock, ListChecks, TrendingUp,
} from "lucide-react";
import { format } from "date-fns";

export const Route = createFileRoute("/_authenticated/")({
  component: Dashboard,
});

function Dashboard() {
  const { user } = useUser();

  const { data: courses = [] } = useQuery({
    queryKey: ["courses"],
    queryFn: async () => (await supabase.from("courses").select("*")).data as Course[] ?? [],
    enabled: !!user,
  });
  const { data: assignments = [] } = useQuery({
    queryKey: ["assignments"],
    queryFn: async () => (await supabase.from("assignments").select("*").order("due_date", { ascending: true })).data as Assignment[] ?? [],
    enabled: !!user,
  });
  const { data: makeup = [] } = useQuery({
    queryKey: ["makeup"],
    queryFn: async () => (await supabase.from("makeup_lessons").select("*").order("date_missed", { ascending: false })).data as MakeupLesson[] ?? [],
    enabled: !!user,
  });

  const courseMap = Object.fromEntries(courses.map((c) => [c.id, c]));
  const upcoming = assignments
    .filter((a) => a.status !== "completed" && a.due_date && (daysUntil(a.due_date) ?? 99) <= 7)
    .slice(0, 8);
  const pendingMakeup = makeup.filter((m) => m.status === "pending");
  const openTasks = assignments.filter((a) => a.status !== "completed").length;
  const completed = assignments.filter((a) => a.status === "completed").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">A snapshot of your semester.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat icon={BookOpen} label="Courses" value={courses.length} />
        <Stat icon={ListChecks} label="Open tasks" value={openTasks} />
        <Stat icon={Clock} label="Make-ups pending" value={pendingMakeup.length} tone="warning" />
        <Stat icon={CheckCircle2} label="Completed" value={completed} tone="success" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="size-4 text-primary" />
              <h2 className="font-semibold">Upcoming deadlines</h2>
            </div>
            <Link to="/assignments" className="text-xs text-muted-foreground hover:text-foreground">View all →</Link>
          </div>
          {upcoming.length === 0 ? (
            <EmptyState text="No deadlines in the next 7 days." />
          ) : (
            <ul className="space-y-2">
              {upcoming.map((a) => {
                const course = a.course_id ? courseMap[a.course_id] : null;
                const days = daysUntil(a.due_date);
                return (
                  <li key={a.id} className="flex items-center gap-3 p-3 rounded-md bg-muted/40 hover:bg-muted transition-colors">
                    <span className="size-2.5 rounded-full shrink-0" style={{ background: course?.color ?? "#6b7280" }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{a.title}</div>
                      <div className="text-xs text-muted-foreground truncate">{course?.name ?? "No course"}</div>
                    </div>
                    <Badge className={PRIORITY_META[a.priority].cls}>{PRIORITY_META[a.priority].label}</Badge>
                    <div className={`text-right text-xs ${dueColor(a.due_date)}`}>
                      <div className="font-semibold">
                        {days! < 0 ? `${Math.abs(days!)}d overdue` : days === 0 ? "Today" : `${days}d`}
                      </div>
                      <div className="opacity-70">{a.due_date && format(new Date(a.due_date), "MMM d")}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 text-warning" />
              <h2 className="font-semibold">Action items</h2>
            </div>
            <Link to="/makeup" className="text-xs text-muted-foreground hover:text-foreground">View all →</Link>
          </div>
          {pendingMakeup.length === 0 ? (
            <EmptyState text="All caught up." />
          ) : (
            <ul className="space-y-2">
              {pendingMakeup.slice(0, 6).map((m) => {
                const course = m.course_id ? courseMap[m.course_id] : null;
                return (
                  <li key={m.id} className="p-3 rounded-md border border-border/60 bg-muted/30">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="size-2 rounded-full" style={{ background: course?.color ?? "#6b7280" }} />
                      <span className="text-xs text-muted-foreground">{course?.name ?? "—"}</span>
                    </div>
                    <div className="text-sm font-medium">{m.topic}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      Missed {format(new Date(m.date_missed), "MMM d, yyyy")}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function Stat({
  icon: Icon, label, value, tone,
}: { icon: any; label: string; value: number; tone?: "warning" | "success" }) {
  const toneCls =
    tone === "warning" ? "text-warning bg-warning/10" :
    tone === "success" ? "text-success bg-success/10" :
    "text-primary bg-primary/10";
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground uppercase tracking-wide">{label}</span>
        <span className={`size-8 rounded-md grid place-items-center ${toneCls}`}>
          <Icon className="size-4" />
        </span>
      </div>
      <div className="mt-2 text-2xl font-bold tabular-nums">{value}</div>
    </Card>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="text-sm text-muted-foreground py-6 text-center">{text}</div>;
}
