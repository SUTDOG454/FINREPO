import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Search, Moon, Sparkles, Gem, Layers, BookOpen } from "lucide-react";
import CalendarTab from "@/components/tabs/CalendarTab";
import AspectsTab from "@/components/tabs/AspectsTab";
import AsteroidsTab from "@/components/tabs/AsteroidsTab";
import LayersTab from "@/components/tabs/LayersTab";
import FrameworkTab from "@/components/tabs/FrameworkTab";
import SynastryViewer from "@/components/SynastryViewer";
import DashboardStats from "@/components/DashboardStats";
import { trpc } from "@/lib/trpc";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("calendar");
  const [searchQuery, setSearchQuery] = useState("");
  const [showSynastry, setShowSynastry] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950 text-slate-100">
      {/* Animated background stars */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_50%,rgba(157,78,221,0.15),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_80%,rgba(0,217,255,0.1),transparent_50%)]" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-purple-900/30 bg-slate-950/80 backdrop-blur-md">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center">
                <Moon className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 via-cyan-400 to-purple-400 bg-clip-text text-transparent">
                AstroDash
              </h1>
            </div>
            <button
              onClick={() => setShowSynastry(!showSynastry)}
              className="px-4 py-2 rounded-lg bg-purple-600/20 border border-purple-500/30 hover:bg-purple-600/30 transition-colors text-sm font-medium text-purple-300"
            >
              {showSynastry ? "Hide" : "Show"} Synastry
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-purple-400/50" />
            <Input
              type="text"
              placeholder="Search aspects, asteroids, framework..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-slate-900/50 border-purple-500/20 text-slate-100 placeholder-slate-500 focus:border-purple-500/50 focus:ring-purple-500/20"
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Tabs Section */}
          <div className="lg:col-span-3">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-5 bg-slate-900/50 border border-purple-500/20 rounded-lg p-1">
                <TabsTrigger
                  value="calendar"
                  className="flex items-center gap-2 data-[state=active]:bg-purple-600/30 data-[state=active]:text-cyan-300 text-slate-400"
                >
                  <Moon className="w-4 h-4" />
                  <span className="hidden sm:inline">Calendar</span>
                </TabsTrigger>
                <TabsTrigger
                  value="aspects"
                  className="flex items-center gap-2 data-[state=active]:bg-purple-600/30 data-[state=active]:text-cyan-300 text-slate-400"
                >
                  <Sparkles className="w-4 h-4" />
                  <span className="hidden sm:inline">Aspects</span>
                </TabsTrigger>
                <TabsTrigger
                  value="asteroids"
                  className="flex items-center gap-2 data-[state=active]:bg-purple-600/30 data-[state=active]:text-cyan-300 text-slate-400"
                >
                  <Gem className="w-4 h-4" />
                  <span className="hidden sm:inline">Asteroids</span>
                </TabsTrigger>
                <TabsTrigger
                  value="layers"
                  className="flex items-center gap-2 data-[state=active]:bg-purple-600/30 data-[state=active]:text-cyan-300 text-slate-400"
                >
                  <Layers className="w-4 h-4" />
                  <span className="hidden sm:inline">Layers</span>
                </TabsTrigger>
                <TabsTrigger
                  value="framework"
                  className="flex items-center gap-2 data-[state=active]:bg-purple-600/30 data-[state=active]:text-cyan-300 text-slate-400"
                >
                  <BookOpen className="w-4 h-4" />
                  <span className="hidden sm:inline">Framework</span>
                </TabsTrigger>
              </TabsList>

              {/* Tab Content */}
              <div className="mt-6 animate-in fade-in duration-300">
                <TabsContent value="calendar" className="space-y-4">
                  <CalendarTab searchQuery={searchQuery} />
                </TabsContent>

                <TabsContent value="aspects" className="space-y-4">
                  <AspectsTab searchQuery={searchQuery} />
                </TabsContent>

                <TabsContent value="asteroids" className="space-y-4">
                  <AsteroidsTab searchQuery={searchQuery} />
                </TabsContent>

                <TabsContent value="layers" className="space-y-4">
                  <LayersTab searchQuery={searchQuery} />
                </TabsContent>

                <TabsContent value="framework" className="space-y-4">
                  <FrameworkTab searchQuery={searchQuery} />
                </TabsContent>
              </div>
            </Tabs>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Dashboard Stats */}
            <DashboardStats />

            {/* Synastry Viewer */}
            {showSynastry && (
              <SynastryViewer />
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-purple-900/30 bg-slate-950/50 mt-12 py-6">
        <div className="container mx-auto px-4 text-center text-slate-500 text-sm">
          <p>AstroDash V2 • Celestial Insights • Powered by Astrology Framework</p>
        </div>
      </footer>
    </div>
  );
}
