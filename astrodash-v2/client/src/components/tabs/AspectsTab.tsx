import { trpc } from "@/lib/trpc";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles, Zap } from "lucide-react";

interface AspectsTabProps {
  searchQuery: string;
}

export default function AspectsTab({ searchQuery }: AspectsTabProps) {
  const { data: aspects, isLoading } = trpc.aspects.getAll.useQuery();

  const filteredAspects =
    aspects?.filter(
      aspect =>
        aspect.interpretation
          ?.toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        aspect.planet1.toLowerCase().includes(searchQuery.toLowerCase()) ||
        aspect.planet2.toLowerCase().includes(searchQuery.toLowerCase()) ||
        aspect.aspectType.toLowerCase().includes(searchQuery.toLowerCase())
    ) || [];

  const getStrengthColor = (score?: number | null) => {
    if (!score) return "bg-slate-600";
    if (score >= 80) return "bg-red-500";
    if (score >= 60) return "bg-orange-500";
    if (score >= 40) return "bg-yellow-500";
    return "bg-blue-500";
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-32 bg-slate-800" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-6">
        <Sparkles className="w-5 h-5 text-cyan-400" />
        <h2 className="text-xl font-semibold text-cyan-300">
          Planetary Aspects
        </h2>
        <span className="ml-auto text-sm text-slate-400">
          {filteredAspects.length} aspects
        </span>
      </div>

      {filteredAspects.length === 0 ? (
        <Card className="bg-slate-900/50 border-purple-500/20 p-8 text-center">
          <p className="text-slate-400">
            No aspects found matching your search.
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
                      {aspect.planet1} {aspect.aspectType} {aspect.planet2}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      <Badge
                        variant="outline"
                        className="bg-purple-500/20 text-purple-300 border-purple-500/30 border"
                      >
                        {aspect.aspectType}
                      </Badge>
                      {aspect.orb && (
                        <Badge
                          variant="outline"
                          className="bg-slate-700/50 text-slate-300 border-slate-600/30 border"
                        >
                          Orb: {parseFloat(aspect.orb.toString()).toFixed(2)}°
                        </Badge>
                      )}
                    </div>
                  </div>
                  {aspect.strengthScore && (
                    <div className="text-right">
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-yellow-400" />
                        <div className="w-20 h-2 bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${getStrengthColor(aspect.strengthScore)} transition-all`}
                            style={{ width: `${aspect.strengthScore}%` }}
                          />
                        </div>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        {aspect.strengthScore}/100
                      </p>
                    </div>
                  )}
                </div>

                {aspect.interpretation && (
                  <p className="text-slate-300 text-sm leading-relaxed">
                    {aspect.interpretation}
                  </p>
                )}

                {aspect.keywords && Array.isArray(aspect.keywords) ? (
                  <div className="flex flex-wrap gap-1 pt-2">
                    {(aspect.keywords as string[])
                      .slice(0, 4)
                      .map((keyword: string, idx: number) => (
                        <Badge
                          key={idx}
                          variant="secondary"
                          className="bg-slate-800/50 text-slate-300 text-xs"
                        >
                          {keyword}
                        </Badge>
                      ))}
                  </div>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
