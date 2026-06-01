import { useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ListChecks, Clock } from "lucide-react";
import { AssignmentDialog } from "./AssignmentDialog";
import { MakeupDialog } from "./MakeupDialog";

export function QuickAdd({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [aOpen, setAOpen] = useState(false);
  const [mOpen, setMOpen] = useState(false);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Quick add</DialogTitle>
            <DialogDescription>What do you want to log?</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              className="h-24 flex-col gap-2"
              onClick={() => { onOpenChange(false); setAOpen(true); }}
            >
              <ListChecks className="size-6 text-primary" />
              <span className="text-sm">Assignment</span>
            </Button>
            <Button
              variant="outline"
              className="h-24 flex-col gap-2"
              onClick={() => { onOpenChange(false); setMOpen(true); }}
            >
              <Clock className="size-6 text-warning" />
              <span className="text-sm">Missed lecture</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <AssignmentDialog open={aOpen} onOpenChange={setAOpen} />
      <MakeupDialog open={mOpen} onOpenChange={setMOpen} />
    </>
  );
}
