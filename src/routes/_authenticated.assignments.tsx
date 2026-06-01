import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { AssignmentDialog } from "@/components/AssignmentDialog";
import {
  type Assignment, type Course,
  daysUntil, dueColor, PRIORITY_META, STATUS_META,
} from "@/lib/types";
import {
  Plus, Pencil, Trash2, Paperclip, Download, ListChecks,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  DndContext, DragOverlay, PointerSensor, useSensor, useSensors,
  closestCorners, type DragEndEvent,
} from "@dnd-kit/core";
import { useDroppable, useDraggable } from "@dnd-kit/core";

export const Route = createFileRoute("/_authenticated/assignments")({
  component: AssignmentsPage,
});

const STATUSES = ["todo", "in_progress", "completed"] as const;

function AssignmentsPage() {
  const { user } = useUser();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Assignment | null>(null);

  const { data: courses = [] } = useQuery({
    queryKey: ["courses"],
    queryFn: async () => (await supabase.from("courses").select("*")).data as Course[] ?? [],
    enabled: !!user,
  });
  const { data: assignments = [] } = useQuery({
    queryKey: ["assignments"],
    queryFn: async () => (await supabase.from("assignments").select("*").order("due_date", { ascending: true, nullsFirst: false })).data as Assignment[] ?? [],
    enabled: !!user,
  });

  const courseMap = Object.fromEntries(courses.map((c) => [c.id, c]));

  async function remove(a: Assignment) {
    if (!confirm("Delete this assignment?")) return;
    if (a.file_path) await supabase.storage.from("assignment-files").remove([a.file_path]);
    const { error } = await supabase.from("assignments").delete().eq("id", a.id);
    if (error) toast.error(error.message);
    else { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["assignments"] }); }
  }

  async function downloadFile(a: Assignment) {
    if (!a.file_path) return;
    const { data } = await supabase.storage.from("assignment-files").createSignedUrl(a.file_path, 60);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  }

  async function moveStatus(id: string, status: Assignment["status"]) {
    const { error } = await supabase.from("assignments").update({ status }).eq("id", id);
    if (error) toast.error(error.message);
    else qc.invalidateQueries({ queryKey: ["assignments"] });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Assignments</h1>
          <p className="text-sm text-muted-foreground">Track everything due.</p>
        </div>
        <Button onClick={() => { setEditing(null); setOpen(true); }} className="gap-1.5">
          <Plus className="size-4" /> New assignment
        </Button>
      </div>

      <Tabs defaultValue="list">
        <TabsList>
          <TabsTrigger value="list">List</TabsTrigger>
          <TabsTrigger value="kanban">Kanban</TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="mt-4">
          {assignments.length === 0 ? (
            <Card className="p-12 text-center">
              <ListChecks className="size-10 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">No assignments yet.</p>
            </Card>
          ) : (
            <Card className="divide-y divide-border overflow-hidden">
              {assignments.map((a) => {
                const c = a.course_id ? courseMap[a.course_id] : null;
                const days = daysUntil(a.due_date);
                return (
                  <div key={a.id} className="p-4 flex items-center gap-3 hover:bg-muted/30 transition-colors">
                    <span className="size-2.5 rounded-full shrink-0" style={{ background: c?.color ?? "#6b7280" }} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm">{a.title}</span>
                        <Badge className={STATUS_META[a.status].cls}>{STATUS_META[a.status].label}</Badge>
                        <Badge className={PRIORITY_META[a.priority].cls}>{PRIORITY_META[a.priority].label}</Badge>
                        {a.file_name && (
                          <button onClick={() => downloadFile(a)} className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
                            <Paperclip className="size-3" /> {a.file_name}
                          </button>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {c?.name ?? "No course"}
                        {a.description && <> · {a.description.slice(0, 80)}{a.description.length > 80 && "…"}</>}
                      </div>
                    </div>
                    <div className={`text-xs text-right ${dueColor(a.due_date)}`}>
                      {a.due_date ? (
                        <>
                          <div className="font-semibold">
                            {days! < 0 ? `${Math.abs(days!)}d overdue` : days === 0 ? "Today" : days === 1 ? "Tomorrow" : `in ${days}d`}
                          </div>
                          <div className="opacity-70">{format(new Date(a.due_date), "MMM d, p")}</div>
                        </>
                      ) : <span className="opacity-60">No due date</span>}
                    </div>
                    <div className="flex">
                      <Button size="sm" variant="ghost" onClick={() => { setEditing(a); setOpen(true); }}>
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => remove(a)}>
                        <Trash2 className="size-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </Card>
          )}
        </TabsContent>

        <TabsContent value="kanban" className="mt-4">
          <KanbanBoard
            assignments={assignments}
            courseMap={courseMap}
            onMove={moveStatus}
            onEdit={(a) => { setEditing(a); setOpen(true); }}
            onDownload={downloadFile}
          />
        </TabsContent>
      </Tabs>

      <AssignmentDialog open={open} onOpenChange={setOpen} initial={editing} />
    </div>
  );
}

/* ============== Kanban ============== */

function KanbanBoard({
  assignments, courseMap, onMove, onEdit, onDownload,
}: {
  assignments: Assignment[];
  courseMap: Record<string, Course>;
  onMove: (id: string, status: Assignment["status"]) => void;
  onEdit: (a: Assignment) => void;
  onDownload: (a: Assignment) => void;
}) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = assignments.find((a) => a.id === activeId);

  function onEnd(e: DragEndEvent) {
    setActiveId(null);
    const id = e.active.id as string;
    const target = e.over?.id as Assignment["status"] | undefined;
    const a = assignments.find((x) => x.id === id);
    if (!target || !a || a.status === target) return;
    onMove(id, target);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={(e) => setActiveId(e.active.id as string)}
      onDragEnd={onEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <div className="grid md:grid-cols-3 gap-4">
        {STATUSES.map((s) => (
          <KanbanColumn key={s} status={s}
            items={assignments.filter((a) => a.status === s)}
            courseMap={courseMap}
            onEdit={onEdit}
            onDownload={onDownload}
          />
        ))}
      </div>
      <DragOverlay>
        {active && <KanbanCard assignment={active} course={active.course_id ? courseMap[active.course_id] : undefined} dragging />}
      </DragOverlay>
    </DndContext>
  );
}

function KanbanColumn({
  status, items, courseMap, onEdit, onDownload,
}: {
  status: Assignment["status"];
  items: Assignment[];
  courseMap: Record<string, Course>;
  onEdit: (a: Assignment) => void;
  onDownload: (a: Assignment) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div ref={setNodeRef} className={`rounded-lg border border-border bg-card/50 p-3 min-h-[400px] transition-colors ${isOver ? "border-primary bg-primary/5" : ""}`}>
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <Badge className={STATUS_META[status].cls}>{STATUS_META[status].label}</Badge>
        </div>
        <span className="text-xs text-muted-foreground">{items.length}</span>
      </div>
      <div className="space-y-2">
        {items.map((a) => (
          <KanbanCard key={a.id} assignment={a}
            course={a.course_id ? courseMap[a.course_id] : undefined}
            onEdit={() => onEdit(a)}
            onDownload={() => onDownload(a)}
          />
        ))}
        {items.length === 0 && (
          <div className="text-center text-xs text-muted-foreground py-8">Drop here</div>
        )}
      </div>
    </div>
  );
}

function KanbanCard({
  assignment, course, dragging, onEdit, onDownload,
}: {
  assignment: Assignment;
  course?: Course;
  dragging?: boolean;
  onEdit?: () => void;
  onDownload?: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: assignment.id });
  const days = daysUntil(assignment.due_date);
  return (
    <div
      ref={setNodeRef} {...attributes} {...listeners}
      className={`rounded-md border border-border bg-background p-3 cursor-grab active:cursor-grabbing transition-opacity ${
        isDragging ? "opacity-30" : ""
      } ${dragging ? "shadow-xl rotate-2" : ""}`}
    >
      <div className="flex items-start gap-2 mb-1.5">
        <span className="size-2 rounded-full mt-1.5 shrink-0" style={{ background: course?.color ?? "#6b7280" }} />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium leading-snug">{assignment.title}</div>
          {course && <div className="text-xs text-muted-foreground">{course.name}</div>}
        </div>
      </div>
      <div className="flex items-center gap-1.5 flex-wrap mt-2">
        <Badge className={`${PRIORITY_META[assignment.priority].cls} text-[10px] px-1.5 py-0`}>
          {PRIORITY_META[assignment.priority].label}
        </Badge>
        {assignment.due_date && (
          <span className={`text-[11px] ${dueColor(assignment.due_date)}`}>
            {days! < 0 ? `${Math.abs(days!)}d overdue` : days === 0 ? "Today" : `${days}d`}
          </span>
        )}
        {assignment.file_name && onDownload && (
          <button onPointerDown={(e) => e.stopPropagation()} onClick={onDownload} className="text-muted-foreground hover:text-foreground">
            <Download className="size-3" />
          </button>
        )}
        {onEdit && (
          <button onPointerDown={(e) => e.stopPropagation()} onClick={onEdit} className="ml-auto text-muted-foreground hover:text-foreground">
            <Pencil className="size-3" />
          </button>
        )}
      </div>
    </div>
  );
}
