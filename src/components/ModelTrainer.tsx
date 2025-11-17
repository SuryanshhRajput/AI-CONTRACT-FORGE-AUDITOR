import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Upload, Brain, CheckCircle2, AlertCircle, BarChart3 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { trainModelFromDataset, evaluateModel, type TrainingProgress, type TrainingConfig } from "@/lib/modelTrainer";
import { loadDatasetFromFile, loadDatasetFromJSONL, getSampleDataset, getDatasetStats, type DatasetEntry } from "@/lib/dataset";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const ModelTrainer = () => {
  const [dataset, setDataset] = useState<DatasetEntry[]>([]);
  const [isTraining, setIsTraining] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState<TrainingProgress | null>(null);
  const [trainingConfig, setTrainingConfig] = useState<TrainingConfig>({
    epochs: 50,
    batchSize: 32,
    validationSplit: 0.2,
  });
  const [evaluationResults, setEvaluationResults] = useState<any>(null);
  const [modelMetadata, setModelMetadata] = useState<any>(null);
  const { toast } = useToast();

  const handleDatasetUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      let loadedDataset: DatasetEntry[];
      
      if (file.name.endsWith('.jsonl')) {
        loadedDataset = await loadDatasetFromJSONL(file);
      } else if (file.name.endsWith('.json')) {
        loadedDataset = await loadDatasetFromFile(file);
      } else {
        toast({
          title: "Invalid File",
          description: "Please upload a .json or .jsonl file",
          variant: "destructive",
        });
        return;
      }

      setDataset(loadedDataset);
      toast({
        title: "Dataset Loaded",
        description: `Loaded ${loadedDataset.length} entries`,
      });
    } catch (error: any) {
      toast({
        title: "Error Loading Dataset",
        description: error.message || "Failed to load dataset",
        variant: "destructive",
      });
    }
  };

  const handleUseSampleDataset = () => {
    const sample = getSampleDataset();
    setDataset(sample);
    toast({
      title: "Sample Dataset Loaded",
      description: `Loaded ${sample.length} sample entries for testing`,
    });
  };

  const handleTrain = async () => {
    if (dataset.length === 0) {
      toast({
        title: "No Dataset",
        description: "Please load a dataset first",
        variant: "destructive",
      });
      return;
    }

    setIsTraining(true);
    setTrainingProgress(null);
    setEvaluationResults(null);

    try {
      const result = await trainModelFromDataset(
        dataset,
        trainingConfig,
        (progress) => {
          setTrainingProgress(progress);
        }
      );

      setModelMetadata(result.metadata);
      
      // Evaluate on a test set
      const { splitDataset } = await import('@/lib/dataset');
      const { test } = splitDataset(dataset, 0.7, 0.15);
      const evaluation = await evaluateModel(result.model, test);
      setEvaluationResults(evaluation);

      toast({
        title: "Training Complete",
        description: `Model trained with ${(result.metadata.accuracy * 100).toFixed(1)}% accuracy`,
      });
    } catch (error: any) {
      console.error("Training error:", error);
      toast({
        title: "Training Failed",
        description: error.message || "Failed to train model",
        variant: "destructive",
      });
    } finally {
      setIsTraining(false);
      setTrainingProgress(null);
    }
  };

  const stats = dataset.length > 0 ? getDatasetStats(dataset) : null;

  return (
    <div className="container max-w-6xl mx-auto px-4 py-12">
      <div className="mb-8">
        <h2 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent flex items-center gap-2">
          <Brain className="h-8 w-8" />
          ML Model Trainer
        </h2>
        <p className="text-muted-foreground mt-2">
          Train a machine learning model for vulnerability detection using your dataset
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Dataset Section */}
        <Card className="bg-card/50 backdrop-blur-sm border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-primary" />
              Dataset
            </CardTitle>
            <CardDescription>
              Upload your training dataset (JSON or JSONL format)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="flex items-center justify-center w-full h-32 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary transition-colors">
                <div className="flex flex-col items-center justify-center">
                  <Upload className="h-8 w-8 mb-2 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    Click to upload dataset
                  </span>
                  <span className="text-xs text-muted-foreground mt-1">
                    Supports: .json or .jsonl
                  </span>
                </div>
                <input
                  type="file"
                  accept=".json,.jsonl"
                  onChange={handleDatasetUpload}
                  className="hidden"
                />
              </label>
            </div>

            <Button
              onClick={handleUseSampleDataset}
              variant="outline"
              className="w-full"
            >
              Use Sample Dataset
            </Button>

            {stats && (
              <div className="bg-muted/50 rounded-lg p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Entries:</span>
                  <span className="font-medium">{stats.total}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Vulnerable:</span>
                  <span className="font-medium text-red-500">{stats.vulnerable}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Clean:</span>
                  <span className="font-medium text-green-500">{stats.clean}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Vulnerable Ratio:</span>
                  <span className="font-medium">{(stats.vulnerableRatio * 100).toFixed(1)}%</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Training Configuration */}
        <Card className="bg-card/50 backdrop-blur-sm border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              Training Configuration
            </CardTitle>
            <CardDescription>
              Configure model training parameters
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="epochs">Epochs</Label>
              <Input
                id="epochs"
                type="number"
                min="1"
                max="200"
                value={trainingConfig.epochs}
                onChange={(e) =>
                  setTrainingConfig({ ...trainingConfig, epochs: parseInt(e.target.value) || 50 })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="batchSize">Batch Size</Label>
              <Input
                id="batchSize"
                type="number"
                min="1"
                max="128"
                value={trainingConfig.batchSize}
                onChange={(e) =>
                  setTrainingConfig({ ...trainingConfig, batchSize: parseInt(e.target.value) || 32 })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="validationSplit">Validation Split</Label>
              <Input
                id="validationSplit"
                type="number"
                min="0"
                max="0.5"
                step="0.1"
                value={trainingConfig.validationSplit}
                onChange={(e) =>
                  setTrainingConfig({ ...trainingConfig, validationSplit: parseFloat(e.target.value) || 0.2 })
                }
              />
            </div>

            <Button
              onClick={handleTrain}
              disabled={isTraining || dataset.length === 0}
              className="w-full bg-gradient-primary hover:opacity-90"
              size="lg"
            >
              {isTraining ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Training...
                </>
              ) : (
                <>
                  <Brain className="mr-2 h-5 w-5" />
                  Train Model
                </>
              )}
            </Button>

            {trainingProgress && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Epoch {trainingProgress.epoch}</span>
                  <span>Accuracy: {(trainingProgress.accuracy * 100).toFixed(1)}%</span>
                </div>
                <Progress value={(trainingProgress.epoch / trainingConfig.epochs) * 100} />
                <div className="text-xs text-muted-foreground">
                  Loss: {trainingProgress.loss.toFixed(4)}
                  {trainingProgress.valLoss && ` | Val Loss: ${trainingProgress.valLoss.toFixed(4)}`}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Results Section */}
      {(modelMetadata || evaluationResults) && (
        <Card className="mt-6 bg-card/50 backdrop-blur-sm border-border">
          <CardHeader>
            <CardTitle>Training Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {modelMetadata && (
              <Alert className="bg-green-500/10 border-green-500/30">
                <CheckCircle2 className="h-4 w-4 text-green-500" />
                <AlertDescription>
                  <div className="space-y-2">
                    <p className="font-medium">Model Trained Successfully</p>
                    <div className="text-sm space-y-1">
                      <div>Version: {modelMetadata.version}</div>
                      <div>Training Date: {new Date(modelMetadata.trainingDate).toLocaleString()}</div>
                      <div>Accuracy: {(modelMetadata.accuracy * 100).toFixed(2)}%</div>
                    </div>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {evaluationResults && (
              <div className="space-y-4">
                <h3 className="font-semibold">Evaluation Metrics</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-muted/50 rounded-lg p-4">
                    <div className="text-sm text-muted-foreground">Accuracy</div>
                    <div className="text-2xl font-bold">{(evaluationResults.accuracy * 100).toFixed(1)}%</div>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-4">
                    <div className="text-sm text-muted-foreground">Precision</div>
                    <div className="text-2xl font-bold">{(evaluationResults.precision * 100).toFixed(1)}%</div>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-4">
                    <div className="text-sm text-muted-foreground">Recall</div>
                    <div className="text-2xl font-bold">{(evaluationResults.recall * 100).toFixed(1)}%</div>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-4">
                    <div className="text-sm text-muted-foreground">F1 Score</div>
                    <div className="text-2xl font-bold">{(evaluationResults.f1Score * 100).toFixed(1)}%</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-medium">Confusion Matrix</h4>
                  <div className="bg-muted/50 rounded-lg p-4">
                    <table className="w-full text-sm">
                      <thead>
                        <tr>
                          <th></th>
                          <th>Predicted Clean</th>
                          <th>Predicted Vulnerable</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="font-medium">Actual Clean</td>
                          <td className="text-center">{evaluationResults.confusionMatrix[0][0]}</td>
                          <td className="text-center">{evaluationResults.confusionMatrix[0][1]}</td>
                        </tr>
                        <tr>
                          <td className="font-medium">Actual Vulnerable</td>
                          <td className="text-center">{evaluationResults.confusionMatrix[1][0]}</td>
                          <td className="text-center">{evaluationResults.confusionMatrix[1][1]}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};





