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
import type { Course, MakeupLesson } from "@/lib/types";
import { toast } from "sonner";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial?: MakeupLesson | null;
};

export function MakeupDialog({ open, onOpenChange, initial }: Props) {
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

  const [courseId, setCourseId] = useState("");
  const [dateMissed, setDateMissed] = useState("");
  const [topic, setTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<"pending" | "caught_up">("pending");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCourseId(initial?.course_id ?? "");
    setDateMissed(initial?.date_missed ?? new Date().toISOString().slice(0, 10));
    setTopic(initial?.topic ?? "");
    setNotes(initial?.notes ?? "");
    setStatus(initial?.status ?? "pending");
  }, [open, initial]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    try {
      const payload = {
        user_id: user.id,
        course_id: courseId || null,
        date_missed: dateMissed,
        topic, notes: notes || null, status,
      };
      if (initial) {
        const { error } = await supabase.from("makeup_lessons").update(payload).eq("id", initial.id);
        if (error) throw error;
        toast.success("Updated");
      } else {
        const { error } = await supabase.from("makeup_lessons").insert(payload);
        if (error) throw error;
        toast.success("Logged");
      }
      qc.invalidateQueries({ queryKey: ["makeup"] });
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message ?? "Failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit make-up" : "Log missed lecture"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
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
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Date missed</Label>
              <Input type="date" required value={dateMissed} onChange={(e) => setDateMissed(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="caught_up">Caught up</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Topic / Concepts</Label>
            <Input required value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Dijkstra's algorithm" />
          </div>
          <div className="space-y-2">
            <Label>Notes</Label>
            <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
