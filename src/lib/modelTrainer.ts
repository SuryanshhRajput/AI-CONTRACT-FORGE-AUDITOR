// Model training interface and utilities
// Provides UI-friendly training functions

import * as tf from '@tensorflow/tfjs';
import { createModel, trainModel, saveModel, prepareTrainingData, type TrainingData, type ModelMetadata } from './mlModel';
import { type DatasetEntry, splitDataset, getDatasetStats } from './dataset';

export interface TrainingProgress {
  epoch: number;
  loss: number;
  accuracy: number;
  valLoss?: number;
  valAccuracy?: number;
}

export interface TrainingConfig {
  epochs: number;
  batchSize: number;
  validationSplit: number;
  learningRate?: number;
}

export const defaultTrainingConfig: TrainingConfig = {
  epochs: 50,
  batchSize: 32,
  validationSplit: 0.2,
  learningRate: 0.001,
};

// Train model from dataset
export const trainModelFromDataset = async (
  dataset: DatasetEntry[],
  config: TrainingConfig = defaultTrainingConfig,
  onProgress?: (progress: TrainingProgress) => void
): Promise<{ model: tf.Sequential; metadata: ModelMetadata; stats: any }> => {
  // Get dataset statistics
  const stats = getDatasetStats(dataset);
  
  // Split dataset
  const { train, validation } = splitDataset(dataset, 0.8, 0.1);
  
  // Prepare training data
  const trainingData = prepareTrainingData(train);
  const validationData = prepareTrainingData(validation);
  
  // Determine input size from first feature vector
  const inputSize = trainingData.features[0]?.length || 38;
  
  // Create model
  const model = createModel(inputSize);
  
  // Combine training and validation for fit
  const combinedFeatures = [...trainingData.features, ...validationData.features];
  const combinedLabels = [...trainingData.labels, ...validationData.labels];
  const combinedData: TrainingData = {
    features: combinedFeatures,
    labels: combinedLabels,
  };
  
  // Train model
  let finalAccuracy = 0;
  const history = await trainModel(
    model,
    combinedData,
    config.epochs,
    config.batchSize,
    config.validationSplit,
    (epoch, logs) => {
      if (logs) {
        const progress: TrainingProgress = {
          epoch: epoch + 1,
          loss: logs.loss || 0,
          accuracy: logs.acc || 0,
          valLoss: logs.val_loss,
          valAccuracy: logs.val_acc,
        };
        
        if (onProgress) {
          onProgress(progress);
        }
        
        // Track final accuracy
        if (logs.acc) {
          finalAccuracy = logs.acc;
        }
      }
    }
  );
  
  // Get final validation accuracy if available
  const finalMetrics = history.history;
  if (finalMetrics.acc && finalMetrics.acc.length > 0) {
    finalAccuracy = finalMetrics.acc[finalMetrics.acc.length - 1] as number;
  }
  
  // Create metadata
  const metadata: ModelMetadata = {
    version: '1.0.0',
    trainingDate: new Date().toISOString(),
    dataset: 'custom',
    accuracy: finalAccuracy,
    features: [], // Will be populated by getFeatureNames if needed
  };
  
  // Save model
  await saveModel(model, metadata);
  
  return {
    model,
    metadata,
    stats: {
      ...stats,
      trainingSize: train.length,
      validationSize: validation.length,
    },
  };
};

// Evaluate model on test set
export const evaluateModel = async (
  model: tf.Sequential,
  testDataset: DatasetEntry[]
): Promise<{
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  confusionMatrix: number[][];
}> => {
  const { predictVulnerability } = await import('./mlModel');
  
  let truePositives = 0;
  let trueNegatives = 0;
  let falsePositives = 0;
  let falseNegatives = 0;
  
  for (const entry of testDataset) {
    const prediction = await predictVulnerability(model, entry.code);
    const predictedLabel = prediction.label === 'vulnerable' ? 1 : 0;
    const actualLabel = entry.label;
    
    if (predictedLabel === 1 && actualLabel === 1) {
      truePositives++;
    } else if (predictedLabel === 0 && actualLabel === 0) {
      trueNegatives++;
    } else if (predictedLabel === 1 && actualLabel === 0) {
      falsePositives++;
    } else if (predictedLabel === 0 && actualLabel === 1) {
      falseNegatives++;
    }
  }
  
  const accuracy = (truePositives + trueNegatives) / testDataset.length;
  const precision = truePositives / (truePositives + falsePositives) || 0;
  const recall = truePositives / (truePositives + falseNegatives) || 0;
  const f1Score = 2 * (precision * recall) / (precision + recall) || 0;
  
  const confusionMatrix = [
    [trueNegatives, falsePositives],
    [falseNegatives, truePositives],
  ];
  
  return {
    accuracy,
    precision,
    recall,
    f1Score,
    confusionMatrix,
  };
};





