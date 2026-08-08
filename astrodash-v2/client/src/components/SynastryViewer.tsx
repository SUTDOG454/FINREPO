import { trpc } from "@/lib/trpc";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Heart } from "lucide-react";

export default function SynastryViewer() {
  const { data: synastry, isLoading } = trpc.synastry.getExample.useQuery();

  if (isLoading) {
    return (
      <Card className="bg-slate-900/50 border-purple-500/20 p-4">
        <Skeleton className="h-64 bg-slate-800" />
      </Card>
    );
  }

  // Group by direction
  const outerToInner =
    synastry?.filter(s => s.direction === "outer_to_inner") || [];
  const innerToOuter =
    synastry?.filter(s => s.direction === "inner_to_outer") || [];

  return (
    <Card className="bg-gradient-to-br from-slate-900/50 to-purple-900/20 border-purple-500/20 p-5 space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Heart className="w-5 h-5 text-cyan-400" />
        <h3 className="text-lg font-semibold text-cyan-300">
          Synastry: Jenny & Jimmy
        </h3>
      </div>

      {synastry && synastry.length > 0 ? (
        <div className="space-y-4">
          {/* Jimmy's planets in Jenny's houses */}
          {outerToInner.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wide text-slate-400 font-semibold">
                Jimmy's Planets in Jenny's Houses
              </p>
              <div className="space-y-2">
                {outerToInner.map(overlay => (
                  <div
                    key={overlay.id}
                    className="bg-slate-800/50 rounded p-3 border border-slate-700/30 space-y-1"
                  >
                    <div className="flex items-center gap-2">
                      <Badge className="bg-purple-600/30 text-purple-300 border border-purple-500/30 text-xs">
                        {overlay.planetName}
                      </Badge>
                      <span className="text-xs text-slate-400">
                        in House {overlay.outerHouse}
                      </span>
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {overlay.interpretation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Jenny's planets in Jimmy's houses */}
          {innerToOuter.length > 0 && (
            <div className="space-y-2 pt-4 border-t border-slate-700/30">
              <p className="text-xs uppercase tracking-wide text-slate-400 font-semibold">
                Jenny's Planets in Jimmy's Houses
              </p>
              <div className="space-y-2">
                {innerToOuter.map(overlay => (
                  <div
                    key={overlay.id}
                    className="bg-slate-800/50 rounded p-3 border border-slate-700/30 space-y-1"
                  >
                    <div className="flex items-center gap-2">
                      <Badge className="bg-purple-600/30 text-purple-300 border border-purple-500/30 text-xs">
                        {overlay.planetName}
                      </Badge>
                      <span className="text-xs text-slate-400">
                        in House {overlay.innerHouse}
                      </span>
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {overlay.interpretation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <p className="text-slate-400 text-sm text-center py-4">
          No synastry data available
        </p>
      )}
    </Card>
  );
}
