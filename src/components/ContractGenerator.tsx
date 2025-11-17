import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Sparkles, Copy, Check, Rocket, CheckCircle2, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { WalletConnect } from "./WalletConnect";
import { ContractBriefing } from "./ContractBriefing";
import { DeploymentDialog } from "./DeploymentDialog";
import { estimateDeploymentCost, deployContract, compileContract, type DeploymentEstimate, type CompilationResult } from "@/lib/contractDeployment";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { generateContractWithOpenAI } from "@/lib/openai";

const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

export const ContractGenerator = () => {
  const [prompt, setPrompt] = useState("");
  const [generatedCode, setGeneratedCode] = useState("");
  const [briefing, setBriefing] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isCompiling, setIsCompiling] = useState(false);
  const [compilationResult, setCompilationResult] = useState<CompilationResult | null>(null);
  const [compilationError, setCompilationError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [showDeployDialog, setShowDeployDialog] = useState(false);
  const [deploymentEstimate, setDeploymentEstimate] = useState<DeploymentEstimate | null>(null);
  const [isEstimating, setIsEstimating] = useState(false);
  const [isDeploying, setIsDeploying] = useState(false);
  const { toast } = useToast();

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast({
        title: "Error",
        description: "Please describe the contract you want to create",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setCompilationResult(null);
    setCompilationError(null);
    try {
      const result = await generateContractWithOpenAI(prompt);

      setGeneratedCode(result.code);
      setBriefing(result.briefing);
      
      toast({
        title: "Success",
        description: "Smart contract generated successfully! Compiling...",
      });

      // Automatically compile after generation
      await handleCompile(result.code).catch(() => {
        // Error toast already shown within handleCompile
      });
    } catch (error: unknown) {
      console.error("Error:", error);
      const message = getErrorMessage(error, "Failed to generate contract");
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompile = async (code?: string): Promise<CompilationResult> => {
    const codeToCompile = code || generatedCode;
    if (!codeToCompile) {
      toast({
        title: "Error",
        description: "No contract code to compile",
        variant: "destructive",
      });
      return;
    }

    setIsCompiling(true);
    setCompilationError(null);
    setCompilationResult(null);
    
    try {
      const result = await compileContract(codeToCompile);
      setCompilationResult(result);
      setCompilationError(null);
      toast({
        title: "Compilation Success",
        description: "Contract compiled successfully! Ready for deployment.",
      });
      return result;
    } catch (error: unknown) {
      console.error("Compilation error:", error);
      const message = getErrorMessage(error, "Failed to compile contract");
      setCompilationError(message);
      toast({
        title: "Compilation Failed",
        description: message,
        variant: "destructive",
      });
      throw (error instanceof Error ? error : new Error(message));
    } finally {
      setIsCompiling(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(generatedCode);
    setCopied(true);
    toast({
      title: "Copied!",
      description: "Contract code copied to clipboard",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrepareDeployment = async () => {
    if (!walletAddress) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your wallet first",
        variant: "destructive",
      });
      return;
    }

    let currentCompilation = compilationResult;
    if (!currentCompilation) {
      try {
        currentCompilation = await handleCompile();
      } catch {
        return;
      }
    }

    setIsEstimating(true);
    try {
      const estimate = await estimateDeploymentCost(
        currentCompilation.bytecode,
        currentCompilation.abi
      );
      setDeploymentEstimate(estimate);
      setShowDeployDialog(true);
    } catch (error: unknown) {
      console.error("Error estimating deployment:", error);
      const message = getErrorMessage(error, "Failed to estimate deployment cost");
      toast({
        title: "Estimation Failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsEstimating(false);
    }
  };

  const handleDeploy = async () => {
    if (!compilationResult) {
      toast({
        title: "Error",
        description: "No compiled contract available",
        variant: "destructive",
      });
      return;
    }

    setIsDeploying(true);
    try {
      const result = await deployContract(
        compilationResult.bytecode,
        compilationResult.abi
      );
      
      toast({
        title: "Deployment Successful!",
        description: `Contract deployed at: ${result.address}`,
      });
      
      setShowDeployDialog(false);
      setDeploymentEstimate(null);
      
      // Reset states for new deployment
      setGeneratedCode("");
      setBriefing("");
      setCompilationResult(null);
      setPrompt("");
    } catch (error: unknown) {
      console.error("Error deploying contract:", error);
      const message = getErrorMessage(error, "Failed to deploy contract");
      toast({
        title: "Deployment Failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsDeploying(false);
    }
  };

  return (
    <div className="container max-w-6xl mx-auto px-4 py-12">
      {/* Header with Wallet Connect */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            Smart Contract Generator
          </h2>
          <p className="text-muted-foreground mt-2">
            Generate, deploy, and manage your smart contracts with AI
          </p>
        </div>
        <WalletConnect walletAddress={walletAddress} onConnect={setWalletAddress} />
      </div>

      {/* Contract Briefing */}
      {briefing && (
        <div className="mb-6">
          <ContractBriefing briefing={briefing} />
        </div>
      )}

      {/* Compilation Status */}
      {generatedCode && (
        <div className="mb-6">
          <Card className="bg-card/50 backdrop-blur-sm border-border">
            <CardContent className="pt-6">
              {isCompiling ? (
                <div className="flex items-center gap-3">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  <div>
                    <p className="font-medium">Compiling contract...</p>
                    <p className="text-sm text-muted-foreground">
                      This may take a few moments
                    </p>
                  </div>
                </div>
              ) : compilationResult ? (
                <Alert className="bg-green-500/10 border-green-500/30">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  <AlertDescription className="text-green-500">
                    Contract compiled successfully! Ready for deployment.
                  </AlertDescription>
                </Alert>
              ) : compilationError ? (
                <Alert className="bg-red-500/10 border-red-500/30">
                  <AlertCircle className="h-4 w-4 text-red-500" />
                  <AlertDescription className="text-red-500">
                    <div className="space-y-2">
                      <p className="font-medium">Compilation failed:</p>
                      <p className="text-sm whitespace-pre-wrap">{compilationError}</p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCompile()}
                        className="mt-2"
                      >
                        Retry Compilation
                      </Button>
                    </div>
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Contract generated</p>
                    <p className="text-sm text-muted-foreground">
                      Compilation in progress...
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCompile().catch(() => {})}
                  >
                    Compile Contract
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Section */}
        <Card className="bg-card/50 backdrop-blur-sm border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Describe Your Contract
            </CardTitle>
            <CardDescription>
              Tell the AI what kind of smart contract you want to create
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="Example: Create an ERC20 token contract with a total supply of 1 million tokens, mintable only by the owner, and with a transfer fee of 2%..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="min-h-[300px] bg-background/50 border-border focus:border-primary transition-colors"
            />
            <div className="space-y-2">
              <Button
                onClick={handleGenerate}
                disabled={isLoading}
                className="w-full bg-gradient-primary hover:opacity-90 transition-all"
                size="lg"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-5 w-5" />
                    Generate Contract
                  </>
                )}
              </Button>
              
              {generatedCode && compilationResult && walletAddress && (
                <Button
                  onClick={handlePrepareDeployment}
                  disabled={isEstimating || isCompiling}
                  variant="outline"
                  className="w-full border-secondary/50 hover:bg-secondary/10"
                  size="lg"
                >
                  {isEstimating ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Estimating...
                    </>
                  ) : (
                    <>
                      <Rocket className="mr-2 h-5 w-5" />
                      Deploy Contract
                    </>
                  )}
                </Button>
              )}
              {generatedCode && !walletAddress && (
                <Alert className="bg-yellow-500/10 border-yellow-500/30">
                  <AlertCircle className="h-4 w-4 text-yellow-500" />
                  <AlertDescription className="text-yellow-500 text-sm">
                    Connect your wallet to deploy the contract
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Output Section */}
        <Card className="bg-card/50 backdrop-blur-sm border-border">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                Generated Contract
              </CardTitle>
              {generatedCode && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopy}
                  className="border-primary/50 hover:bg-primary/10"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 mr-2" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 mr-2" />
                      Copy
                    </>
                  )}
                </Button>
              )}
            </div>
            <CardDescription>
              Your AI-generated Solidity smart contract
            </CardDescription>
          </CardHeader>
          <CardContent>
            {generatedCode ? (
              <pre className="bg-background/50 p-4 rounded-lg overflow-x-auto max-h-[400px] border border-border">
                <code className="text-sm text-secondary">{generatedCode}</code>
              </pre>
            ) : (
              <div className="flex flex-col items-center justify-center h-[400px] text-muted-foreground">
                <Sparkles className="h-12 w-12 mb-4 opacity-50" />
                <p className="text-center">
                  Your generated contract will appear here
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Deployment Dialog */}
      {deploymentEstimate && (
        <DeploymentDialog
          open={showDeployDialog}
          onOpenChange={setShowDeployDialog}
          estimatedGas={deploymentEstimate.estimatedGas}
          estimatedCost={deploymentEstimate.estimatedCost}
          onConfirm={handleDeploy}
        />
      )}
    </div>
  );
};
