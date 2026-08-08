import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen } from "lucide-react";

interface FrameworkTabProps {
  searchQuery: string;
}

export default function FrameworkTab({ searchQuery }: FrameworkTabProps) {
  const { data: allEntries, isLoading } = trpc.framework.getAll.useQuery();
  const [activeCategory, setActiveCategory] = useState("zodiac_sign");

  const categories = [
    { id: "zodiac_sign", label: "Zodiac Signs" },
    { id: "planet", label: "Planets" },
    { id: "house", label: "Houses" },
  ];

  const filteredEntries =
    allEntries?.filter(entry => {
      const matchesCategory = entry.category === activeCategory;
      const matchesSearch =
        entry.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.interpretation?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    }) || [];

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-48 bg-slate-800" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-6">
        <BookOpen className="w-5 h-5 text-cyan-400" />
        <h2 className="text-xl font-semibold text-cyan-300">
          Astrological Framework
        </h2>
      </div>

      <Tabs
        value={activeCategory}
        onValueChange={setActiveCategory}
        className="w-full"
      >
        <TabsList className="grid w-full grid-cols-3 bg-slate-900/50 border border-purple-500/20 rounded-lg p-1">
          {categories.map(cat => (
            <TabsTrigger
              key={cat.id}
              value={cat.id}
              className="data-[state=active]:bg-purple-600/30 data-[state=active]:text-cyan-300 text-slate-400"
            >
              {cat.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {categories.map(cat => (
          <TabsContent key={cat.id} value={cat.id} className="space-y-4 mt-6">
            {filteredEntries.length === 0 ? (
              <Card className="bg-slate-900/50 border-purple-500/20 p-8 text-center">
                <p className="text-slate-400">
                  No {cat.label.toLowerCase()} found matching your search.
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredEntries.map(entry => (
                  <Card
                    key={entry.id}
                    className="bg-slate-900/50 border-purple-500/20 hover:border-purple-500/40 hover:bg-slate-900/70 transition-all p-5"
                  >
                    <div className="space-y-3">
                      <h3 className="font-semibold text-cyan-300 text-lg">
                        {entry.name}
                      </h3>

                      {entry.description && (
                        <p className="text-slate-300 text-sm leading-relaxed">
                          {entry.description}
                        </p>
                      )}

                      {entry.interpretation && (
                        <div className="bg-slate-800/50 rounded p-3 border border-slate-700/30">
                          <p className="text-slate-300 text-sm leading-relaxed">
                            {entry.interpretation}
                          </p>
                        </div>
                      )}

                      {entry.rulerships ? (
                        <div className="text-sm">
                          <p className="text-slate-400 text-xs uppercase tracking-wide mb-1">
                            Rulerships
                          </p>
                          <p className="text-slate-300">
                            {typeof entry.rulerships === "string"
                              ? entry.rulerships
                              : JSON.stringify(
                                  entry.rulerships as Record<string, unknown>
                                )}
                          </p>
                        </div>
                      ) : null}

                      {entry.shadowTraits ? (
                        <div className="text-sm pt-2 border-t border-slate-700/30">
                          <p className="text-slate-400 text-xs uppercase tracking-wide mb-1">
                            Shadow Traits
                          </p>
                          <p className="text-slate-300">{entry.shadowTraits}</p>
                        </div>
                      ) : null}

                      {entry.vocational ? (
                        <div className="text-sm">
                          <p className="text-slate-400 text-xs uppercase tracking-wide mb-1">
                            Vocational
                          </p>
                          <p className="text-slate-300">{entry.vocational}</p>
                        </div>
                      ) : null}

                      {entry.keywords && Array.isArray(entry.keywords) ? (
                        <div className="flex flex-wrap gap-1 pt-2">
                          {(entry.keywords as string[]).map(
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
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
