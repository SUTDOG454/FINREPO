import { trpc } from "@/lib/trpc";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Gem } from "lucide-react";

interface AsteroidsTabProps {
  searchQuery: string;
}

export default function AsteroidsTab({ searchQuery }: AsteroidsTabProps) {
  const { data: asteroids, isLoading } = trpc.asteroids.getAll.useQuery();

  const filteredAsteroids =
    asteroids?.filter(
      asteroid =>
        asteroid.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asteroid.delineation
          ?.toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        asteroid.archetype?.toLowerCase().includes(searchQuery.toLowerCase())
    ) || [];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-48 bg-slate-800" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-6">
        <Gem className="w-5 h-5 text-cyan-400" />
        <h2 className="text-xl font-semibold text-cyan-300">
          Asteroid Archetypes
        </h2>
        <span className="ml-auto text-sm text-slate-400">
          {filteredAsteroids.length} asteroids
        </span>
      </div>

      {filteredAsteroids.length === 0 ? (
        <Card className="bg-slate-900/50 border-purple-500/20 p-8 text-center">
          <p className="text-slate-400">
            No asteroids found matching your search.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredAsteroids.map(asteroid => (
            <Card
              key={asteroid.id}
              className="bg-slate-900/50 border-purple-500/20 hover:border-purple-500/40 hover:bg-slate-900/70 transition-all p-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <h3 className="font-semibold text-cyan-300 text-lg">
                      {asteroid.name}
                    </h3>
                    {asteroid.number && (
                      <p className="text-xs text-slate-500">
                        Asteroid #{asteroid.number}
                      </p>
                    )}
                  </div>
                  {asteroid.glyph && (
                    <div className="text-2xl text-purple-400">
                      {asteroid.glyph}
                    </div>
                  )}
                </div>

                {asteroid.archetype && (
                  <Badge className="bg-purple-600/30 text-purple-300 border border-purple-500/30">
                    {asteroid.archetype}
                  </Badge>
                )}

                {asteroid.delineation && (
                  <p className="text-slate-300 text-sm leading-relaxed">
                    {asteroid.delineation}
                  </p>
                )}

                {asteroid.keywords && Array.isArray(asteroid.keywords) ? (
                  <div className="flex flex-wrap gap-1 pt-2">
                    {(asteroid.keywords as string[]).map(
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
      )}
    </div>
  );
}
