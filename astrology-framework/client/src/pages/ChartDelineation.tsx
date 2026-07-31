"use client";

import { useState, useMemo, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AlertCircle, Loader2, Star, Zap, Moon, Sun } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface BirthData {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  latitude: number;
  longitude: number;
  timezone: number;
}

export default function ChartDelineation() {
  const [birthData, setBirthData] = useState<BirthData>({
    year: 1990,
    month: 1,
    day: 15,
    hour: 12,
    minute: 0,
    latitude: 40.7128,
    longitude: -74.006,
    timezone: -5,
  });

  const [isValid, setIsValid] = useState(true);

  // Validate birth data
  useEffect(() => {
    const valid =
      birthData.year >= 1900 &&
      birthData.year <= 2100 &&
      birthData.month >= 1 &&
      birthData.month <= 12 &&
      birthData.day >= 1 &&
      birthData.day <= 31 &&
      birthData.hour >= 0 &&
      birthData.hour <= 23 &&
      birthData.minute >= 0 &&
      birthData.minute <= 59 &&
      birthData.latitude >= -90 &&
      birthData.latitude <= 90 &&
      birthData.longitude >= -180 &&
      birthData.longitude <= 180;
    setIsValid(valid);
  }, [birthData]);

  // Call tRPC to calculate chart with strength
  const { data: chartResponse, isLoading, error } = trpc.ephemeris.calculateChartWithStrength.useQuery(
    {
      year: birthData.year,
      month: birthData.month,
      day: birthData.day,
      hour: birthData.hour,
      minute: birthData.minute,
      second: 0,
      latitude: birthData.latitude,
      longitude: birthData.longitude,
      timezone: birthData.timezone,
    },
    { enabled: isValid, staleTime: 0 }
  );

  const chartData = chartResponse?.data;

  const handleInputChange = (field: keyof BirthData, value: string | number) => {
    setBirthData((prev) => ({
      ...prev,
      [field]: typeof value === "string" ? (field.includes("latitude") || field.includes("longitude") ? parseFloat(value) : parseInt(value)) : value,
    }));
  };

  const getProficiencyColor = (level: string) => {
    switch (level) {
      case "Master":
        return "bg-yellow-500/20 text-yellow-600 border-yellow-200";
      case "Advanced":
        return "bg-blue-500/20 text-blue-600 border-blue-200";
      case "Intermediate":
        return "bg-green-500/20 text-green-600 border-green-200";
      default:
        return "bg-gray-500/20 text-gray-600 border-gray-200";
    }
  };

  const getProficiencyIcon = (level: string) => {
    switch (level) {
      case "Master":
        return <Star className="w-4 h-4" />;
      case "Advanced":
        return <Zap className="w-4 h-4" />;
      case "Intermediate":
        return <Moon className="w-4 h-4" />;
      default:
        return <Sun className="w-4 h-4" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-blue-950 to-slate-950 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center gap-3">
            <Sun className="w-10 h-10 text-yellow-500" />
            Chart Delineation & Strength Calculator
          </h1>
          <p className="text-gray-300">Enter your birth data to receive real-time planetary strength analysis and chart interpretation</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Birth Data Input Form */}
          <Card className="lg:col-span-1 bg-slate-900/50 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Birth Data</CardTitle>
              <CardDescription>Enter your birth information for chart calculation</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Date Inputs */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <Label className="text-xs text-gray-300">Year</Label>
                  <Input
                    type="number"
                    min="1900"
                    max="2100"
                    value={birthData.year}
                    onChange={(e) => handleInputChange("year", e.target.value)}
                    className="bg-slate-800 border-slate-600 text-white"
                  />
                </div>
                <div>
                  <Label className="text-xs text-gray-300">Month</Label>
                  <Input
                    type="number"
                    min="1"
                    max="12"
                    value={birthData.month}
                    onChange={(e) => handleInputChange("month", e.target.value)}
                    className="bg-slate-800 border-slate-600 text-white"
                  />
                </div>
                <div>
                  <Label className="text-xs text-gray-300">Day</Label>
                  <Input
                    type="number"
                    min="1"
                    max="31"
                    value={birthData.day}
                    onChange={(e) => handleInputChange("day", e.target.value)}
                    className="bg-slate-800 border-slate-600 text-white"
                  />
                </div>
              </div>

              {/* Time Inputs */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs text-gray-300">Hour</Label>
                  <Input
                    type="number"
                    min="0"
                    max="23"
                    value={birthData.hour}
                    onChange={(e) => handleInputChange("hour", e.target.value)}
                    className="bg-slate-800 border-slate-600 text-white"
                  />
                </div>
                <div>
                  <Label className="text-xs text-gray-300">Minute</Label>
                  <Input
                    type="number"
                    min="0"
                    max="59"
                    value={birthData.minute}
                    onChange={(e) => handleInputChange("minute", e.target.value)}
                    className="bg-slate-800 border-slate-600 text-white"
                  />
                </div>
              </div>

              {/* Location Inputs */}
              <div>
                <Label className="text-xs text-gray-300">Latitude</Label>
                <Input
                  type="number"
                  min="-90"
                  max="90"
                  step="0.01"
                  value={birthData.latitude}
                  onChange={(e) => handleInputChange("latitude", e.target.value)}
                  className="bg-slate-800 border-slate-600 text-white"
                />
              </div>

              <div>
                <Label className="text-xs text-gray-300">Longitude</Label>
                <Input
                  type="number"
                  min="-180"
                  max="180"
                  step="0.01"
                  value={birthData.longitude}
                  onChange={(e) => handleInputChange("longitude", e.target.value)}
                  className="bg-slate-800 border-slate-600 text-white"
                />
              </div>

              <div>
                <Label className="text-xs text-gray-300">Timezone (UTC offset)</Label>
                <Input
                  type="number"
                  min="-12"
                  max="14"
                  step="0.5"
                  value={birthData.timezone}
                  onChange={(e) => handleInputChange("timezone", e.target.value)}
                  className="bg-slate-800 border-slate-600 text-white"
                />
              </div>

              {!isValid && (
                <Alert className="bg-red-500/10 border-red-500/20">
                  <AlertCircle className="h-4 w-4 text-red-500" />
                  <AlertDescription className="text-red-400 text-sm">Please enter valid birth data</AlertDescription>
                </Alert>
              )}

              {isLoading && (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="w-6 h-6 animate-spin text-yellow-500" />
                </div>
              )}

              {error && (
                <Alert className="bg-red-500/10 border-red-500/20">
                  <AlertCircle className="h-4 w-4 text-red-500" />
                  <AlertDescription className="text-red-400 text-sm">Error calculating chart. Please check your data.</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Results Panel */}
          <div className="lg:col-span-2 space-y-6">
            {chartData && !isLoading ? (
              <>
                {/* Chart Signature */}
                <Card className="bg-slate-900/50 border-slate-700">
                  <CardHeader>
                    <CardTitle className="text-white">Chart Signature</CardTitle>
                    <CardDescription>Your three most powerful planets</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {chartData?.signature?.planets?.map((planet: any, idx: number) => (
                        <div key={idx} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-white font-semibold">{planet?.planet}</span>
                            <Badge className={getProficiencyColor(planet?.proficiencyLevel || "Beginner")}>
                              {getProficiencyIcon(planet?.proficiencyLevel || "Beginner")}
                              <span className="ml-1">{planet?.proficiencyLevel}</span>
                            </Badge>
                          </div>
                          <Progress value={((planet?.totalScore || 0) / 100) * 100} className="h-2 bg-slate-700" />
                          <p className="text-sm text-gray-300">{(planet?.totalScore || 0).toFixed(1)} / 100 points</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-6 p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                      <p className="text-sm text-gray-200">{chartData?.signature?.interpretation}</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Strength Rankings */}
                <Card className="bg-slate-900/50 border-slate-700">
                  <CardHeader>
                    <CardTitle className="text-white">Planetary Strength Rankings</CardTitle>
                    <CardDescription>All planets ranked by total power</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Tabs defaultValue="strength" className="w-full">
                      <TabsList className="grid w-full grid-cols-2 bg-slate-800">
                        <TabsTrigger value="strength" className="text-xs">
                          Strength
                        </TabsTrigger>
                        <TabsTrigger value="dignity" className="text-xs">
                          Dignity
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent value="strength" className="space-y-3 mt-4">
                        {(chartData?.strengths || [])
                          .sort((a: any, b: any) => (b?.totalScore || 0) - (a?.totalScore || 0))
                          .map((strength: any, idx: number) => (
                            <div key={idx} className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-white font-medium">{strength?.planet}</span>
                                <span className="text-yellow-400 font-semibold">{(strength?.totalScore || 0).toFixed(1)}</span>
                              </div>
                              <Progress value={((strength?.totalScore || 0) / 100) * 100} className="h-1.5 bg-slate-700" />
                            </div>
                          ))}
                      </TabsContent>

                      <TabsContent value="dignity" className="space-y-3 mt-4">
                        {(chartData?.strengths || []).map((strength: any, idx: number) => (
                          <div key={idx} className="flex items-center justify-between p-2 bg-slate-800/50 rounded">
                            <span className="text-white">{strength?.planet}</span>
                            <div className="text-right">
                              <p className="text-sm text-yellow-400 font-semibold">{strength?.essentialDignity?.dignity}</p>
                              <p className="text-xs text-gray-400">{strength?.essentialDignity?.points} points</p>
                            </div>
                          </div>
                        ))}
                      </TabsContent>


                    </Tabs>
                  </CardContent>
                </Card>

                {/* Life Area Emphasis */}
                <Card className="bg-slate-900/50 border-slate-700">
                  <CardHeader>
                    <CardTitle className="text-white">Life Area Emphasis</CardTitle>
                    <CardDescription>Which areas of life are most emphasized in your chart</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-3">
                      {(chartData?.lifeAreas || []).slice(0, 6).map((area: any, idx: number) => (
                        <div key={idx} className="p-3 bg-slate-800/50 rounded-lg border border-slate-700">
                          <p className="text-sm font-semibold text-white">{area?.area}</p>
                          <Progress value={(area?.emphasis || 0) * 10} className="h-1.5 mt-2 bg-slate-700" />
                          <p className="text-xs text-gray-400 mt-1">{(area?.emphasis || 0).toFixed(1)}/10</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card className="bg-slate-900/50 border-slate-700 lg:col-span-2">
                <CardContent className="flex items-center justify-center py-12">
                  {isLoading ? (
                    <div className="flex flex-col items-center gap-2">
                      <Loader2 className="w-8 h-8 animate-spin text-yellow-500" />
                      <p className="text-gray-300">Calculating your chart...</p>
                    </div>
                  ) : (
                    <p className="text-gray-400">Enter valid birth data to see results</p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
