import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertTriangle, CheckCircle } from "lucide-react";

interface DeploymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  estimatedGas: string;
  estimatedCost: string;
  onConfirm: () => Promise<void>;
}

export const DeploymentDialog = ({
  open,
  onOpenChange,
  estimatedGas,
  estimatedCost,
  onConfirm,
}: DeploymentDialogProps) => {
  const [isDeploying, setIsDeploying] = useState(false);

  const handleConfirm = async () => {
    setIsDeploying(true);
    try {
      await onConfirm();
    } finally {
      setIsDeploying(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-accent" />
            Confirm Deployment
          </DialogTitle>
          <DialogDescription>
            Review the deployment details before proceeding
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <Alert className="bg-muted/50 border-border">
            <AlertDescription>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Estimated Gas:</span>
                  <span className="font-medium">{estimatedGas}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Estimated Cost:</span>
                  <span className="font-medium text-accent">{estimatedCost} ETH</span>
                </div>
              </div>
            </AlertDescription>
          </Alert>

          <Alert className="bg-primary/10 border-primary/30">
            <CheckCircle className="h-4 w-4" />
            <AlertDescription className="text-sm">
              Once deployed, the contract will be immutable and permanently on the blockchain.
              Make sure you've reviewed the code carefully.
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isDeploying}
            className="border-border"
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isDeploying}
            className="bg-gradient-primary hover:opacity-90"
          >
            {isDeploying ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Deploying...
              </>
            ) : (
              "Confirm & Deploy"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
