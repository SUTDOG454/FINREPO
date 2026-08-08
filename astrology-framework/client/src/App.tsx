import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Navigation from "./components/Navigation";
import Home from "./pages/Home";
import Documentation from "./pages/Documentation";
import Calculator from "./pages/Calculator";
import Asteroids from "./pages/Asteroids";
import ChartTypes from "./pages/ChartTypes";
import Guides from "./pages/Guides";
import ChartDelineation from "./pages/ChartDelineation";
import { Analytics } from "@vercel/analytics/react";

function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/documentation"} component={Documentation} />
      <Route path={"/calculator"} component={Calculator} />
      <Route path={"/chart-delineation"} component={ChartDelineation} />
      <Route path={"/chart-types"} component={ChartTypes} />
      <Route path={"/guides"} component={Guides} />
      <Route path={"/asteroids"} component={Asteroids} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Navigation />
          <Router />
          <Analytics />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
