import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Shield, Upload, FileText, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { scanContract, type ScanResult, type VulnerabilityFinding } from "@/lib/vulnerabilityScanner";
import { analyzeContractSecurity } from "@/lib/openai";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

export const ContractAuditor = () => {
  const [contractCode, setContractCode] = useState("");
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [aiReport, setAiReport] = useState<string>("");
  const [isScanning, setIsScanning] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Accept .sol files and .jsonl files
    const validExtensions = [".sol", ".jsonl"];
    const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf("."));
    
    if (!validExtensions.includes(fileExtension)) {
      toast({
        title: "Invalid File",
        description: "Please upload a .sol (Solidity) or .jsonl (JSON Lines) file",
        variant: "destructive",
      });
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      
      // If it's a JSONL file, extract the contract code
      if (fileExtension === ".jsonl") {
        try {
          const jsonlLines = content.trim().split("\n");
          // Get the first valid JSON line
          for (const line of jsonlLines) {
            if (line.trim()) {
              const jsonData = JSON.parse(line);
              // Try to extract contract code from common JSONL formats
              if (jsonData.code || jsonData.contract || jsonData.source) {
                setContractCode(jsonData.code || jsonData.contract || jsonData.source);
                return;
              }
            }
          }
          throw new Error("No contract code found in JSONL file");
        } catch (error: any) {
          toast({
            title: "Invalid JSONL",
            description: error.message || "Could not parse JSONL file. Expected format: {\"code\": \"...\"} or {\"contract\": \"...\"}",
            variant: "destructive",
          });
          return;
        }
      } else {
        // It's a .sol file, use content directly
        setContractCode(content);
      }
    };
    reader.readAsText(file);
  };

  const handleScan = async () => {
    if (!contractCode.trim()) {
      toast({
        title: "Error",
        description: "Please provide contract code to scan",
        variant: "destructive",
      });
      return;
    }

    setIsScanning(true);
    try {
      // Try to load ML model
      const { loadModel } = await import('@/lib/mlModel');
      const { model } = await loadModel();
      
      const result = await scanContract(contractCode, model || undefined);
      setScanResult(result);
      
      toast({
        title: "Scan Complete",
        description: `Found ${result.findings.length} potential issues`,
      });
    } catch (error: any) {
      console.error("Scan error:", error);
      toast({
        title: "Scan Failed",
        description: error.message || "Failed to scan contract",
        variant: "destructive",
      });
    } finally {
      setIsScanning(false);
    }
  };

  const handleGenerateReport = async () => {
    if (!scanResult || !contractCode) {
      toast({
        title: "Error",
        description: "Please scan the contract first",
        variant: "destructive",
      });
      return;
    }

    setIsGeneratingReport(true);
    try {
      const report = await analyzeContractSecurity(contractCode, scanResult.findings);
      setAiReport(report);
      
      toast({
        title: "Report Generated",
        description: "AI security report generated successfully",
      });
    } catch (error: any) {
      console.error("Report generation error:", error);
      toast({
        title: "Report Generation Failed",
        description: error.message || "Failed to generate report",
        variant: "destructive",
      });
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-red-500/10 text-red-500 border-red-500/30";
      case "high":
        return "bg-orange-500/10 text-orange-500 border-orange-500/30";
      case "medium":
        return "bg-yellow-500/10 text-yellow-500 border-yellow-500/30";
      case "low":
        return "bg-blue-500/10 text-blue-500 border-blue-500/30";
      default:
        return "bg-gray-500/10 text-gray-500 border-gray-500/30";
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "critical":
      case "high":
        return <AlertTriangle className="h-4 w-4" />;
      case "medium":
        return <XCircle className="h-4 w-4" />;
      default:
        return <CheckCircle2 className="h-4 w-4" />;
    }
  };

  const criticalCount = scanResult?.findings.filter((f) => f.severity === "critical").length || 0;
  const highCount = scanResult?.findings.filter((f) => f.severity === "high").length || 0;
  const mediumCount = scanResult?.findings.filter((f) => f.severity === "medium").length || 0;

  return (
    <div className="container max-w-7xl mx-auto px-4 py-12">
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent flex items-center gap-2">
          <Shield className="h-8 w-8" />
          Smart Contract Security Auditor
        </h2>
        <p className="text-muted-foreground mt-2">
          Analyze Solidity smart contracts using rule-based detection and ML model (TensorFlow.js). Supports .sol and .jsonl file formats. Train your own model in the Trainer section.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Section */}
        <Card className="bg-card/50 backdrop-blur-sm border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Contract Input
            </CardTitle>
            <CardDescription>
              Upload a .sol or .jsonl file, or paste your Solidity contract code
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="flex items-center justify-center w-full h-32 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary transition-colors">
                <div className="flex flex-col items-center justify-center">
                  <Upload className="h-8 w-8 mb-2 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {selectedFile ? selectedFile.name : "Click to upload .sol or .jsonl file"}
                  </span>
                  <span className="text-xs text-muted-foreground mt-1">
                    Supports: .sol (Solidity) or .jsonl (JSON Lines)
                  </span>
                </div>
                <input
                  type="file"
                  accept=".sol,.jsonl"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Or paste contract code:</label>
              <Textarea
                placeholder="// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract MyContract {
    // Your contract code here
}"
                value={contractCode}
                onChange={(e) => setContractCode(e.target.value)}
                className="min-h-[400px] bg-background/50 border-border focus:border-primary transition-colors font-mono text-sm"
              />
            </div>

            <Button
              onClick={handleScan}
              disabled={isScanning || !contractCode.trim()}
              className="w-full bg-gradient-primary hover:opacity-90 transition-all"
              size="lg"
            >
              {isScanning ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Scanning...
                </>
              ) : (
                <>
                  <Shield className="mr-2 h-5 w-5" />
                  Scan Contract
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Results Section */}
        <Card className="bg-card/50 backdrop-blur-sm border-border">
          <CardHeader>
            <CardTitle>Scan Results</CardTitle>
            <CardDescription>
              Vulnerability findings and security analysis
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!scanResult ? (
              <div className="flex flex-col items-center justify-center h-[500px] text-muted-foreground">
                <Shield className="h-12 w-12 mb-4 opacity-50" />
                <p className="text-center">
                  Scan results will appear here
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Summary */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-red-500">{criticalCount}</div>
                    <div className="text-sm text-muted-foreground">Critical</div>
                  </div>
                  <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-orange-500">{highCount}</div>
                    <div className="text-sm text-muted-foreground">High</div>
                  </div>
                  <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-yellow-500">{mediumCount}</div>
                    <div className="text-sm text-muted-foreground">Medium</div>
                  </div>
                </div>

                {/* Metadata */}
                <div className="bg-muted/50 rounded-lg p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Contract:</span>
                    <span className="font-medium">{scanResult.metadata.contractName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Solidity Version:</span>
                    <span className="font-medium">{scanResult.metadata.pragmaVersion}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Functions:</span>
                    <span className="font-medium">{scanResult.metadata.totalFunctions}</span>
                  </div>
                </div>

                {/* Generate AI Report Button */}
                <Button
                  onClick={handleGenerateReport}
                  disabled={isGeneratingReport}
                  className="w-full"
                  variant="outline"
                >
                  {isGeneratingReport ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating Report...
                    </>
                  ) : (
                    <>
                      <FileText className="mr-2 h-4 w-4" />
                      Generate AI Security Report
                    </>
                  )}
                </Button>

                {/* Findings List */}
                <ScrollArea className="h-[300px]">
                  <div className="space-y-3">
                    {scanResult.findings.length === 0 ? (
                      <Alert className="bg-green-500/10 border-green-500/30">
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                        <AlertDescription className="text-green-500">
                          No vulnerabilities detected! Contract appears secure.
                        </AlertDescription>
                      </Alert>
                    ) : (
                      scanResult.findings.map((finding, index) => (
                        <Alert
                          key={finding.issue_id}
                          className={getSeverityColor(finding.severity)}
                        >
                          <div className="flex items-start gap-3">
                            {getSeverityIcon(finding.severity)}
                            <div className="flex-1 space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold">{finding.type}</span>
                                <Badge variant="outline" className={getSeverityColor(finding.severity)}>
                                  {finding.severity}
                                </Badge>
                              </div>
                              <p className="text-sm">{finding.description}</p>
                              {finding.function && (
                                <p className="text-xs text-muted-foreground">
                                  Function: {finding.function} | Lines: {finding.start_line}-{finding.end_line}
                                </p>
                              )}
                              {finding.remediation && (
                                <div className="mt-2 p-2 bg-background/50 rounded text-xs">
                                  <strong>Remediation:</strong> {finding.remediation}
                                </div>
                              )}
                            </div>
                          </div>
                        </Alert>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* AI Report Section */}
      {aiReport && (
        <Card className="mt-6 bg-card/50 backdrop-blur-sm border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              AI-Generated Security Report
            </CardTitle>
            <CardDescription>
              Comprehensive security analysis and recommendations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[500px]">
              <div className="prose prose-invert max-w-none whitespace-pre-wrap text-foreground">
                {aiReport}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

