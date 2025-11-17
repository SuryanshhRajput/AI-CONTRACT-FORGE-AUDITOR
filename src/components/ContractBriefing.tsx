import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText } from "lucide-react";

interface ContractBriefingProps {
  briefing: string;
}

export const ContractBriefing = ({ briefing }: ContractBriefingProps) => {
  if (!briefing) return null;

  return (
    <Card className="bg-card/50 backdrop-blur-sm border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-secondary" />
          Contract Summary
        </CardTitle>
        <CardDescription>
          Plain English explanation of your smart contract
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="prose prose-invert max-w-none">
          <p className="text-foreground whitespace-pre-wrap">{briefing}</p>
        </div>
      </CardContent>
    </Card>
  );
};
