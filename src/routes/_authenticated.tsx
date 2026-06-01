import { createFileRoute, Outlet, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useUser } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  GraduationCap, LayoutDashboard, BookOpen, ListChecks, Clock,
  Plus, LogOut,
} from "lucide-react";
import { QuickAdd } from "@/components/QuickAdd";

export const Route = createFileRoute("/_authenticated")({
  component: AuthLayout,
});

const NAV = [
  { to: "/",            label: "Dashboard",   icon: LayoutDashboard },
  { to: "/courses",     label: "Courses",     icon: BookOpen },
  { to: "/assignments", label: "Assignments", icon: ListChecks },
  { to: "/makeup",      label: "Make-ups",    icon: Clock },
] as const;

function AuthLayout() {
  const { user, loading } = useUser();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [quickOpen, setQuickOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  if (loading || !user) {
    return (
      <div className="min-h-screen grid place-items-center text-muted-foreground text-sm">
        Loading…
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="size-7 rounded-md bg-primary/20 grid place-items-center">
              <GraduationCap className="size-4 text-primary" />
            </div>
            <span className="font-semibold text-sm">Scholar</span>
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((n) => {
              const active = n.to === "/" ? path === "/" : path.startsWith(n.to);
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  className={`px-3 py-1.5 rounded-md text-sm flex items-center gap-2 transition-colors ${
                    active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                  }`}
                >
                  <n.icon className="size-4" />
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Button size="sm" onClick={() => setQuickOpen(true)} className="gap-1.5">
              <Plus className="size-4" /> Quick add
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="rounded-full size-8 p-0">
                  <span className="text-xs font-semibold">
                    {user.email?.[0].toUpperCase()}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem disabled className="text-xs opacity-70">{user.email}</DropdownMenuItem>
                <DropdownMenuItem onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/auth" }); }}>
                  <LogOut className="size-4 mr-2" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        {/* Mobile nav */}
        <nav className="md:hidden flex items-center gap-1 px-2 pb-2 overflow-x-auto">
          {NAV.map((n) => {
            const active = n.to === "/" ? path === "/" : path.startsWith(n.to);
            return (
              <Link key={n.to} to={n.to}
                className={`px-3 py-1.5 rounded-md text-xs flex items-center gap-1.5 whitespace-nowrap ${
                  active ? "bg-accent text-accent-foreground" : "text-muted-foreground"
                }`}>
                <n.icon className="size-3.5" />{n.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>

      {/* Floating Quick-Add */}
      <button
        onClick={() => setQuickOpen(true)}
        className="md:hidden fixed bottom-6 right-6 size-14 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 grid place-items-center hover:scale-105 transition-transform"
        aria-label="Quick add"
      >
        <Plus className="size-6" />
      </button>

      <QuickAdd open={quickOpen} onOpenChange={setQuickOpen} />
    </div>
  );
}
