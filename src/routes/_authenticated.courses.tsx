import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CourseDialog } from "@/components/CourseDialog";
import type { Course } from "@/lib/types";
import { Plus, Pencil, Trash2, BookOpen } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/courses")({
  component: CoursesPage,
});

function CoursesPage() {
  const { user } = useUser();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [filter, setFilter] = useState<"all" | "enrolled" | "tutoring">("all");

  const { data: courses = [] } = useQuery({
    queryKey: ["courses"],
    queryFn: async () => (await supabase.from("courses").select("*").order("created_at", { ascending: false })).data as Course[] ?? [],
    enabled: !!user,
  });

  async function remove(id: string) {
    if (!confirm("Delete this course?")) return;
    const { error } = await supabase.from("courses").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["courses"] }); }
  }

  const visible = courses.filter((c) => filter === "all" || c.kind === filter);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Courses</h1>
          <p className="text-sm text-muted-foreground">Classes you're taking and tutoring.</p>
        </div>
        <Button onClick={() => { setEditing(null); setOpen(true); }} className="gap-1.5">
          <Plus className="size-4" /> New course
        </Button>
      </div>

      <div className="flex gap-1 bg-muted/50 p-1 rounded-md w-fit">
        {(["all", "enrolled", "tutoring"] as const).map((k) => (
          <button key={k} onClick={() => setFilter(k)}
            className={`px-3 py-1 rounded text-xs capitalize transition-colors ${
              filter === k ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}>
            {k}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <Card className="p-12 text-center">
          <BookOpen className="size-10 mx-auto text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">No courses yet. Add your first one to start tracking.</p>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visible.map((c) => (
            <Card key={c.id} className="p-5 group relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1" style={{ background: c.color }} />
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <h3 className="font-semibold leading-tight">{c.name}</h3>
                  {c.professor && <p className="text-xs text-muted-foreground mt-0.5">{c.professor}</p>}
                </div>
                <Badge variant="outline" className="capitalize text-xs">{c.kind}</Badge>
              </div>
              {c.schedule && (
                <p className="text-xs text-muted-foreground">{c.schedule}</p>
              )}
              <div className="mt-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button size="sm" variant="ghost" onClick={() => { setEditing(c); setOpen(true); }}>
                  <Pencil className="size-3.5" />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => remove(c.id)}>
                  <Trash2 className="size-3.5 text-destructive" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <CourseDialog open={open} onOpenChange={setOpen} initial={editing} />
    </div>
  );
}
