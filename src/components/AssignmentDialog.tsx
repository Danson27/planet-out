import { useEffect, useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Assignment, Course } from "@/lib/types";
import { toast } from "sonner";
import { Paperclip, X } from "lucide-react";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial?: Assignment | null;
  defaultCourseId?: string;
};

export function AssignmentDialog({ open, onOpenChange, initial, defaultCourseId }: Props) {
  const { user } = useUser();
  const qc = useQueryClient();
  const { data: courses = [] } = useQuery({
    queryKey: ["courses"],
    queryFn: async () => {
      const { data } = await supabase.from("courses").select("*").order("name");
      return (data ?? []) as Course[];
    },
    enabled: !!user,
  });

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [courseId, setCourseId] = useState<string>("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
  const [status, setStatus] = useState<"todo" | "in_progress" | "completed">("todo");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(initial?.title ?? "");
    setDescription(initial?.description ?? "");
    setCourseId(initial?.course_id ?? defaultCourseId ?? "");
    setDueDate(initial?.due_date ? initial.due_date.slice(0, 16) : "");
    setPriority(initial?.priority ?? "medium");
    setStatus(initial?.status ?? "todo");
    setFile(null);
  }, [open, initial, defaultCourseId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    try {
      let file_path = initial?.file_path ?? null;
      let file_name = initial?.file_name ?? null;
      if (file) {
        const path = `${user.id}/${Date.now()}-${file.name}`;
        const { error: upErr } = await supabase.storage
          .from("assignment-files").upload(path, file);
        if (upErr) throw upErr;
        file_path = path;
        file_name = file.name;
      }
      const payload = {
        user_id: user.id,
        course_id: courseId || null,
        title,
        description: description || null,
        due_date: dueDate ? new Date(dueDate).toISOString() : null,
        priority, status,
        file_path, file_name,
      };
      if (initial) {
        const { error } = await supabase.from("assignments").update(payload).eq("id", initial.id);
        if (error) throw error;
        toast.success("Assignment updated");
      } else {
        const { error } = await supabase.from("assignments").insert(payload);
        if (error) throw error;
        toast.success("Assignment added");
      }
      qc.invalidateQueries({ queryKey: ["assignments"] });
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message ?? "Failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit assignment" : "New assignment"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label>Title</Label>
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Problem Set 4" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Course</Label>
              <Select value={courseId || "none"} onValueChange={(v) => setCourseId(v === "none" ? "" : v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No course</SelectItem>
                  {courses.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      <span className="flex items-center gap-2">
                        <span className="size-2 rounded-full" style={{ background: c.color }} />
                        {c.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Due date</Label>
              <Input type="datetime-local" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">To-Do</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Notes</Label>
            <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Reading, problems, references…" />
          </div>
          <div className="space-y-2">
            <Label>Attachment</Label>
            {(file || initial?.file_name) && (
              <div className="flex items-center gap-2 text-xs bg-muted rounded-md px-2 py-1.5">
                <Paperclip className="size-3.5" />
                <span className="truncate flex-1">{file?.name ?? initial?.file_name}</span>
                {file && (
                  <button type="button" onClick={() => setFile(null)}>
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            )}
            <Input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : initial ? "Save" : "Add"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
