import { trpc } from "@/lib/trpc";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Layers } from "lucide-react";

interface LayersTabProps {
  searchQuery: string;
}

export default function LayersTab({ searchQuery }: LayersTabProps) {
  const { data: layers, isLoading } = trpc.layers.getAll.useQuery();

  const filteredLayers =
    layers?.filter(
      layer =>
        layer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        layer.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        layer.interpretation?.toLowerCase().includes(searchQuery.toLowerCase())
    ) || [];

  const groupedByType = filteredLayers.reduce(
    (acc, layer) => {
      if (!acc[layer.layerType]) {
        acc[layer.layerType] = [];
      }
      acc[layer.layerType].push(layer);
      return acc;
    },
    {} as Record<string, typeof filteredLayers>
  );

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
        <Layers className="w-5 h-5 text-cyan-400" />
        <h2 className="text-xl font-semibold text-cyan-300">
          Technical Layers
        </h2>
        <span className="ml-auto text-sm text-slate-400">
          {filteredLayers.length} layers
        </span>
      </div>

      {filteredLayers.length === 0 ? (
        <Card className="bg-slate-900/50 border-purple-500/20 p-8 text-center">
          <p className="text-slate-400">
            No technical layers found matching your search.
          </p>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedByType).map(([layerType, items]) => (
            <div key={layerType} className="space-y-3">
              <div className="flex items-center gap-2">
                <Badge className="bg-cyan-600/30 text-cyan-300 border border-cyan-500/30 capitalize">
                  {layerType.replace(/_/g, " ")}
                </Badge>
                <div className="flex-1 h-px bg-gradient-to-r from-cyan-500/30 to-transparent" />
              </div>

              <div className="space-y-3">
                {items.map(layer => (
                  <Card
                    key={layer.id}
                    className="bg-slate-900/50 border-purple-500/20 hover:border-purple-500/40 hover:bg-slate-900/70 transition-all p-4"
                  >
                    <div className="space-y-3">
                      <h3 className="font-semibold text-cyan-300">
                        {layer.name}
                      </h3>

                      {layer.description && (
                        <p className="text-slate-300 text-sm leading-relaxed">
                          {layer.description}
                        </p>
                      )}

                      {layer.calculation && (
                        <div className="bg-slate-800/50 rounded p-3 border border-slate-700/30">
                          <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">
                            Calculation
                          </p>
                          <p className="text-slate-300 font-mono text-sm">
                            {layer.calculation}
                          </p>
                        </div>
                      )}

                      {layer.interpretation && (
                        <div className="pt-2 border-t border-slate-700/30">
                          <p className="text-slate-300 text-sm leading-relaxed">
                            {layer.interpretation}
                          </p>
                        </div>
                      )}

                      {layer.keywords && Array.isArray(layer.keywords) ? (
                        <div className="flex flex-wrap gap-1 pt-2">
                          {(layer.keywords as string[]).map(
                            (keyword: string, idx: number) => (
                              <Badge
                                key={idx}
                                variant="secondary"
                                className="bg-slate-800/50 text-slate-300 text-xs"
                              >
                                {keyword}
                              </Badge>
                            )
                          )}
                        </div>
                      ) : null}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
