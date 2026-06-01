import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MakeupDialog } from "@/components/MakeupDialog";
import type { Course, MakeupLesson } from "@/lib/types";
import { Plus, Pencil, Trash2, Check, RotateCcw, Clock } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/makeup")({
  component: MakeupPage,
});

function MakeupPage() {
  const { user } = useUser();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<MakeupLesson | null>(null);

  const { data: courses = [] } = useQuery({
    queryKey: ["courses"],
    queryFn: async () => (await supabase.from("courses").select("*")).data as Course[] ?? [],
    enabled: !!user,
  });
  const { data: items = [] } = useQuery({
    queryKey: ["makeup"],
    queryFn: async () => (await supabase.from("makeup_lessons").select("*").order("date_missed", { ascending: false })).data as MakeupLesson[] ?? [],
    enabled: !!user,
  });
  const courseMap = Object.fromEntries(courses.map((c) => [c.id, c]));

  async function remove(id: string) {
    if (!confirm("Delete this entry?")) return;
    const { error } = await supabase.from("makeup_lessons").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["makeup"] }); }
  }

  async function toggleStatus(m: MakeupLesson) {
    const next = m.status === "pending" ? "caught_up" : "pending";
    const { error } = await supabase.from("makeup_lessons").update({ status: next }).eq("id", m.id);
    if (error) toast.error(error.message);
    else qc.invalidateQueries({ queryKey: ["makeup"] });
  }

  const pending = items.filter((m) => m.status === "pending");
  const done = items.filter((m) => m.status === "caught_up");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Make-up lessons</h1>
          <p className="text-sm text-muted-foreground">Lectures and recitations to catch up on.</p>
        </div>
        <Button onClick={() => { setEditing(null); setOpen(true); }} className="gap-1.5">
          <Plus className="size-4" /> Log missed lecture
        </Button>
      </div>

      <Section title="Pending" tone="warning" count={pending.length} items={pending}
        courseMap={courseMap} onToggle={toggleStatus} onEdit={(m) => { setEditing(m); setOpen(true); }} onDelete={remove} />

      <Section title="Caught up" tone="success" count={done.length} items={done}
        courseMap={courseMap} onToggle={toggleStatus} onEdit={(m) => { setEditing(m); setOpen(true); }} onDelete={remove} />

      <MakeupDialog open={open} onOpenChange={setOpen} initial={editing} />
    </div>
  );
}

function Section({
  title, tone, count, items, courseMap, onToggle, onEdit, onDelete,
}: {
  title: string;
  tone: "warning" | "success";
  count: number;
  items: MakeupLesson[];
  courseMap: Record<string, Course>;
  onToggle: (m: MakeupLesson) => void;
  onEdit: (m: MakeupLesson) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <h2 className="font-semibold">{title}</h2>
        <Badge className={tone === "warning" ? "bg-warning/20 text-warning" : "bg-success/20 text-success"}>{count}</Badge>
      </div>
      {items.length === 0 ? (
        <Card className="p-8 text-center">
          <Clock className="size-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-sm text-muted-foreground">Nothing here.</p>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {items.map((m) => {
            const c = m.course_id ? courseMap[m.course_id] : null;
            return (
              <Card key={m.id} className="p-4 group">
                <div className="flex items-start gap-3">
                  <span className="size-2.5 rounded-full mt-1.5 shrink-0" style={{ background: c?.color ?? "#6b7280" }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium">{m.topic}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {c?.name ?? "No course"} · {format(new Date(m.date_missed), "MMM d, yyyy")}
                    </div>
                    {m.notes && <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{m.notes}</p>}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button size="sm" variant="outline" onClick={() => onToggle(m)} className="gap-1.5 h-7 text-xs">
                    {m.status === "pending"
                      ? (<><Check className="size-3" /> Mark caught up</>)
                      : (<><RotateCcw className="size-3" /> Mark pending</>)}
                  </Button>
                  <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => onEdit(m)}>
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => onDelete(m.id)}>
                    <Trash2 className="size-3.5 text-destructive" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
