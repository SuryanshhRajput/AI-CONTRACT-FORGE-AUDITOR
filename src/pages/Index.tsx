import { useState } from "react";
import { Hero } from "@/components/Hero";
import { ContractGenerator } from "@/components/ContractGenerator";
import { ContractAuditor } from "@/components/ContractAuditor";
import { ModelTrainer } from "@/components/ModelTrainer";
import { Button } from "@/components/ui/button";
import { Home, Code, Shield, Brain } from "lucide-react";

type View = "home" | "generator" | "auditor" | "trainer";

const Index = () => {
  const [currentView, setCurrentView] = useState<View>("home");

  const handleGetStarted = () => {
    setCurrentView("generator");
  };

  const handleAudit = () => {
    setCurrentView("auditor");
  };

  const handleBackToHome = () => {
    setCurrentView("home");
  };

  return (
    <div className="min-h-screen">
      {/* Navigation Bar */}
      {(currentView === "generator" || currentView === "auditor" || currentView === "trainer") && (
        <div className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container flex h-14 items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={handleBackToHome}
                className="flex items-center gap-2"
              >
                <Home className="h-4 w-4" />
                Home
              </Button>
              <div className="h-4 w-px bg-border" />
              <Button
                variant={currentView === "generator" ? "secondary" : "ghost"}
                onClick={() => setCurrentView("generator")}
                className="flex items-center gap-2"
              >
                <Code className="h-4 w-4" />
                Generator
              </Button>
              <Button
                variant={currentView === "auditor" ? "secondary" : "ghost"}
                onClick={() => setCurrentView("auditor")}
                className="flex items-center gap-2"
              >
                <Shield className="h-4 w-4" />
                Auditor
              </Button>
              <Button
                variant={currentView === "trainer" ? "secondary" : "ghost"}
                onClick={() => setCurrentView("trainer")}
                className="flex items-center gap-2"
              >
                <Brain className="h-4 w-4" />
                Trainer
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      {currentView === "home" && (
        <Hero onGetStarted={handleGetStarted} onAudit={handleAudit} />
      )}
      {currentView === "generator" && <ContractGenerator />}
      {currentView === "auditor" && <ContractAuditor />}
      {currentView === "trainer" && <ModelTrainer />}
    </div>
  );
};

export default Index;
