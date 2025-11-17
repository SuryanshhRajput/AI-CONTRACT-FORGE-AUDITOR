import { Button } from "@/components/ui/button";
import { Sparkles, Code, Zap, Shield } from "lucide-react";

interface HeroProps {
  onGetStarted: () => void;
  onAudit: () => void;
}

export const Hero = ({ onGetStarted, onAudit }: HeroProps) => {
  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/20 rounded-full blur-3xl animate-float" style={{ animationDelay: "2s" }} />
      </div>

      <div className="container relative z-10 px-4 md:px-6">
        <div className="flex flex-col items-center text-center space-y-8 max-w-4xl mx-auto">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/30 rounded-full animate-glow-pulse">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium text-primary">AI-Powered Smart Contracts</span>
          </div>

          {/* Main heading */}
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight">
            <span className="bg-gradient-primary bg-clip-text text-transparent">
              AI Contract Forge
            </span>
          </h1>

          {/* Subheading */}
          <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl">
            Build production-ready smart contracts in minutes, not hours. Powered by AI, Hardhat, and Ethers.js
          </p>

          {/* Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-3xl mt-8">
            <div className="p-4 bg-card/50 backdrop-blur-sm border border-border rounded-lg hover:border-primary/50 transition-all">
              <Code className="h-8 w-8 text-primary mb-2 mx-auto" />
              <h3 className="font-semibold mb-1">AI Generation</h3>
              <p className="text-sm text-muted-foreground">Generate contracts from natural language</p>
            </div>
            <div className="p-4 bg-card/50 backdrop-blur-sm border border-border rounded-lg hover:border-primary/50 transition-all">
              <Shield className="h-8 w-8 text-secondary mb-2 mx-auto" />
              <h3 className="font-semibold mb-1">Security Audit</h3>
              <p className="text-sm text-muted-foreground">Detect vulnerabilities automatically</p>
            </div>
            <div className="p-4 bg-card/50 backdrop-blur-sm border border-border rounded-lg hover:border-primary/50 transition-all">
              <Zap className="h-8 w-8 text-accent mb-2 mx-auto" />
              <h3 className="font-semibold mb-1">Fast Development</h3>
              <p className="text-sm text-muted-foreground">Deploy in minutes</p>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 mt-4">
            <Button 
              onClick={onGetStarted}
              size="lg"
              className="text-lg px-8 py-6 bg-gradient-primary hover:opacity-90 transition-all animate-glow-pulse"
            >
              Generate Contract
              <Sparkles className="ml-2 h-5 w-5" />
            </Button>
            <Button 
              onClick={onAudit}
              size="lg"
              variant="outline"
              className="text-lg px-8 py-6 border-secondary/50 hover:bg-secondary/10 transition-all"
            >
              Audit Contract
              <Shield className="ml-2 h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
