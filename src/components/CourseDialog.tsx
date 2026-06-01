import { useEffect, useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";
import { COURSE_COLORS, type Course } from "@/lib/types";
import { toast } from "sonner";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial?: Course | null;
};

export function CourseDialog({ open, onOpenChange, initial }: Props) {
  const { user } = useUser();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [professor, setProfessor] = useState("");
  const [schedule, setSchedule] = useState("");
  const [color, setColor] = useState(COURSE_COLORS[0]);
  const [kind, setKind] = useState<"enrolled" | "tutoring">("enrolled");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? "");
    setProfessor(initial?.professor ?? "");
    setSchedule(initial?.schedule ?? "");
    setColor(initial?.color ?? COURSE_COLORS[0]);
    setKind(initial?.kind ?? "enrolled");
  }, [open, initial]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    try {
      const payload = {
        user_id: user.id,
        name,
        professor: professor || null,
        schedule: schedule || null,
        color, kind,
      };
      if (initial) {
        const { error } = await supabase.from("courses").update(payload).eq("id", initial.id);
        if (error) throw error;
        toast.success("Course updated");
      } else {
        const { error } = await supabase.from("courses").insert(payload);
        if (error) throw error;
        toast.success("Course added");
      }
      qc.invalidateQueries({ queryKey: ["courses"] });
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
          <DialogTitle>{initial ? "Edit course" : "New course"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label>Name</Label>
            <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Algorithms" />
          </div>
          <div className="space-y-2">
            <Label>Professor</Label>
            <Input value={professor} onChange={(e) => setProfessor(e.target.value)} placeholder="Dr. Knuth" />
          </div>
          <div className="space-y-2">
            <Label>Schedule</Label>
            <Input value={schedule} onChange={(e) => setSchedule(e.target.value)} placeholder="Mon/Wed 10:00–11:30" />
          </div>
          <div className="space-y-2">
            <Label>Type</Label>
            <div className="flex gap-2">
              {(["enrolled", "tutoring"] as const).map((k) => (
                <button
                  key={k} type="button"
                  onClick={() => setKind(k)}
                  className={`flex-1 px-3 py-2 rounded-md border text-sm capitalize transition-colors ${
                    kind === k ? "bg-primary/20 border-primary text-foreground" : "border-border text-muted-foreground hover:bg-accent/50"
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Color</Label>
            <div className="flex flex-wrap gap-2">
              {COURSE_COLORS.map((c) => (
                <button
                  key={c} type="button"
                  onClick={() => setColor(c)}
                  className={`size-7 rounded-full border-2 transition-transform ${color === c ? "border-foreground scale-110" : "border-transparent"}`}
                  style={{ background: c }}
                />
              ))}
            </div>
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
