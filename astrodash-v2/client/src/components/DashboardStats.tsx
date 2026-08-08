import { trpc } from "@/lib/trpc";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Moon, BookOpen, Clock } from "lucide-react";

export default function DashboardStats() {
  const { data: stats, isLoading } = trpc.dashboard.getStats.useQuery();

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24 bg-slate-800" />
        <Skeleton className="h-24 bg-slate-800" />
        <Skeleton className="h-24 bg-slate-800" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Total Moon Events */}
      <Card className="bg-gradient-to-br from-slate-900/50 to-purple-900/20 border-purple-500/20 hover:border-purple-500/40 transition-all p-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Moon className="w-5 h-5 text-cyan-400" />
            <h3 className="text-sm font-semibold text-slate-300">
              Moon Aspect Events
            </h3>
          </div>
          <p className="text-3xl font-bold text-cyan-300">
            {stats?.totalMoonEvents || 0}
          </p>
          <p className="text-xs text-slate-500">
            Total lunar events in calendar
          </p>
        </div>
      </Card>

      {/* Framework Sections */}
      <Card className="bg-gradient-to-br from-slate-900/50 to-purple-900/20 border-purple-500/20 hover:border-purple-500/40 transition-all p-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-cyan-400" />
            <h3 className="text-sm font-semibold text-slate-300">
              Framework Sections
            </h3>
          </div>
          <p className="text-3xl font-bold text-cyan-300">
            {stats?.frameworkSections || 0}
          </p>
          <p className="text-xs text-slate-500">Astrological categories</p>
        </div>
      </Card>

      {/* Last Updated */}
      <Card className="bg-gradient-to-br from-slate-900/50 to-purple-900/20 border-purple-500/20 hover:border-purple-500/40 transition-all p-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-cyan-400" />
            <h3 className="text-sm font-semibold text-slate-300">
              Last Updated
            </h3>
          </div>
          <p className="text-lg font-bold text-cyan-300">
            {stats?.lastUpdated
              ? new Date(stats.lastUpdated).toLocaleDateString()
              : "N/A"}
          </p>
          <p className="text-xs text-slate-500">
            {stats?.lastUpdated
              ? new Date(stats.lastUpdated).toLocaleTimeString()
              : "Unknown"}
          </p>
        </div>
      </Card>
    </div>
  );
}
