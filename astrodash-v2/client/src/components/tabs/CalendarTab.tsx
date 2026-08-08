import { trpc } from "@/lib/trpc";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, Clock, Moon } from "lucide-react";

const aspectCategoryColors: Record<string, string> = {
  conjunction: "bg-red-500/20 text-red-300 border-red-500/30",
  opposition: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  trine: "bg-green-500/20 text-green-300 border-green-500/30",
  square: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
  sextile: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  quincunx: "bg-orange-500/20 text-orange-300 border-orange-500/30",
  ingress: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
};

interface CalendarTabProps {
  searchQuery: string;
}

export default function CalendarTab({ searchQuery }: CalendarTabProps) {
  const { data: aspects, isLoading } = trpc.calendar.getMoonAspects.useQuery();

  const filteredAspects =
    aspects?.filter(
      aspect =>
        aspect.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        aspect.aspectType.toLowerCase().includes(searchQuery.toLowerCase()) ||
        aspect.moonSign?.toLowerCase().includes(searchQuery.toLowerCase())
    ) || [];

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-24 bg-slate-800" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-6">
        <Calendar className="w-5 h-5 text-cyan-400" />
        <h2 className="text-xl font-semibold text-cyan-300">
          Moon Aspects Calendar
        </h2>
        <span className="ml-auto text-sm text-slate-400">
          {filteredAspects.length} events
        </span>
      </div>

      {filteredAspects.length === 0 ? (
        <Card className="bg-slate-900/50 border-purple-500/20 p-8 text-center">
          <p className="text-slate-400">
            No moon aspects found matching your search.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredAspects.map(aspect => (
            <Card
              key={aspect.id}
              className="bg-slate-900/50 border-purple-500/20 hover:border-purple-500/40 hover:bg-slate-900/70 transition-all p-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="font-semibold text-cyan-300 mb-2">
                      {aspect.aspectType}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      <Badge
                        variant="outline"
                        className={`${aspectCategoryColors[aspect.aspectCategory] || "bg-slate-700/50 text-slate-300 border-slate-600/30"} border`}
                      >
                        {aspect.aspectCategory}
                      </Badge>
                      {aspect.moonSign && (
                        <Badge
                          variant="outline"
                          className="bg-purple-500/20 text-purple-300 border-purple-500/30 border"
                        >
                          <Moon className="w-3 h-3 mr-1" />
                          {aspect.moonSign}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-sm">
                    <div className="flex items-center gap-1 text-slate-400 mb-1">
                      <Calendar className="w-4 h-4" />
                      {new Date(aspect.date).toLocaleDateString()}
                    </div>
                    {aspect.time && (
                      <div className="flex items-center gap-1 text-slate-400">
                        <Clock className="w-4 h-4" />
                        {aspect.time}
                      </div>
                    )}
                  </div>
                </div>

                {aspect.description && (
                  <p className="text-slate-300 text-sm leading-relaxed">
                    {aspect.description}
                  </p>
                )}

                {aspect.moonDegree && (
                  <div className="text-xs text-slate-500">
                    Moon Degree:{" "}
                    {parseFloat(aspect.moonDegree.toString()).toFixed(2)}°
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
