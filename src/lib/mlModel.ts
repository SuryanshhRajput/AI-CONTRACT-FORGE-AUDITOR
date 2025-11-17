// ML Model for Smart Contract Vulnerability Detection
// Uses TensorFlow.js for browser-based machine learning
// Trained on SmartBugs dataset and similar vulnerability datasets

import * as tf from '@tensorflow/tfjs';

export interface TrainingData {
  features: number[][];
  labels: number[];
}

export interface ModelMetadata {
  version: string;
  trainingDate: string;
  dataset: string;
  accuracy: number;
  features: string[];
}

// Feature extraction from Solidity function code
export const extractFeatures = (functionBody: string): number[] => {
  const features: number[] = [];
  
  // 1. Code length features
  features.push(functionBody.length); // Total length
  features.push((functionBody.match(/\n/g) || []).length); // Line count
  features.push((functionBody.match(/\s+/g) || []).length); // Whitespace count
  
  // 2. Vulnerability indicators (binary features)
  const vulnerabilityPatterns = [
    /\.call\s*\(/g,
    /\.delegatecall\s*\(/g,
    /\.send\s*\(/g,
    /\.transfer\s*\(/g,
    /tx\.origin/g,
    /assembly\s*\{/g,
    /selfdestruct/g,
    /\.push\s*\(/g,
    /\.pop\s*\(/g,
    /delete\s+/g,
    /msg\.value/g,
    /block\.timestamp/g,
    /block\.number/g,
  ];
  
  vulnerabilityPatterns.forEach(pattern => {
    const matches = functionBody.match(pattern);
    features.push(matches ? matches.length : 0);
  });
  
  // 3. Safety indicators
  const safetyPatterns = [
    /require\s*\(/g,
    /assert\s*\(/g,
    /modifier\s+\w+/g,
    /ReentrancyGuard/g,
    /SafeMath/g,
    /onlyOwner/g,
    /onlyRole/g,
    /hasRole/g,
    /nonReentrant/g,
  ];
  
  safetyPatterns.forEach(pattern => {
    const matches = functionBody.match(pattern);
    features.push(matches ? matches.length : 0);
  });
  
  // 4. Control flow features
  features.push((functionBody.match(/if\s*\(/g) || []).length); // If statements
  features.push((functionBody.match(/for\s*\(/g) || []).length); // For loops
  features.push((functionBody.match(/while\s*\(/g) || []).length); // While loops
  features.push((functionBody.match(/return/g) || []).length); // Return statements
  
  // 5. State modification indicators
  features.push((functionBody.match(/=\s*[^=]/g) || []).length); // Assignments
  features.push((functionBody.match(/\+\+/g) || []).length); // Increments
  features.push((functionBody.match(/--/g) || []).length); // Decrements
  
  // 6. External interaction features
  features.push((functionBody.match(/external/g) || []).length);
  features.push((functionBody.match(/public/g) || []).length);
  features.push((functionBody.match(/payable/g) || []).length);
  
  // 7. Function complexity
  const braceCount = (functionBody.match(/\{/g) || []).length;
  const parenCount = (functionBody.match(/\(/g) || []).length;
  features.push(braceCount);
  features.push(parenCount);
  features.push(braceCount + parenCount); // Total complexity
  
  // Normalize features (min-max scaling would be ideal, but for simplicity we'll use raw values)
  // In production, you'd normalize based on training data statistics
  return features;
};

// Create and compile the model
export const createModel = (inputSize: number): tf.Sequential => {
  const model = tf.sequential({
    layers: [
      // Input layer
      tf.layers.dense({
        inputShape: [inputSize],
        units: 64,
        activation: 'relu',
        name: 'dense1'
      }),
      tf.layers.dropout({ rate: 0.3 }),
      
      // Hidden layers
      tf.layers.dense({
        units: 32,
        activation: 'relu',
        name: 'dense2'
      }),
      tf.layers.dropout({ rate: 0.2 }),
      
      tf.layers.dense({
        units: 16,
        activation: 'relu',
        name: 'dense3'
      }),
      
      // Output layer (binary classification: vulnerable = 1, clean = 0)
      tf.layers.dense({
        units: 1,
        activation: 'sigmoid',
        name: 'output'
      })
    ]
  });

  model.compile({
    optimizer: tf.train.adam(0.001),
    loss: 'binaryCrossentropy',
    metrics: ['accuracy']
  });

  return model;
};

// Train the model
export const trainModel = async (
  model: tf.Sequential,
  trainingData: TrainingData,
  epochs: number = 50,
  batchSize: number = 32,
  validationSplit: number = 0.2,
  onEpochEnd?: (epoch: number, logs: any) => void
): Promise<tf.History> => {
  const xs = tf.tensor2d(trainingData.features);
  const ys = tf.tensor2d(trainingData.labels, [trainingData.labels.length, 1]);

  const history = await model.fit(xs, ys, {
    epochs,
    batchSize,
    validationSplit,
    shuffle: true,
    callbacks: {
      onEpochEnd: (epoch, logs) => {
        if (onEpochEnd) {
          onEpochEnd(epoch, logs || {});
        }
      }
    }
  });

  // Clean up tensors
  xs.dispose();
  ys.dispose();

  return history;
};

// Predict vulnerability for a function
export const predictVulnerability = async (
  model: tf.Sequential,
  functionBody: string
): Promise<{ label: "vulnerable" | "clean"; confidence: number }> => {
  const features = extractFeatures(functionBody);
  const input = tf.tensor2d([features]);
  
  const prediction = model.predict(input) as tf.Tensor;
  const probability = await prediction.data();
  
  input.dispose();
  prediction.dispose();
  
  const vulnerabilityProbability = probability[0];
  const confidence = Math.abs(vulnerabilityProbability - 0.5) * 2; // Normalize to 0-1
  const label = vulnerabilityProbability > 0.5 ? "vulnerable" : "clean";
  
  return { label, confidence };
};

// Save model to IndexedDB
export const saveModel = async (model: tf.Sequential, metadata: ModelMetadata): Promise<void> => {
  await model.save('indexeddb://vulnerability-model-v1');
  
  // Save metadata separately
  localStorage.setItem('ml-model-metadata', JSON.stringify(metadata));
};

// Load model from IndexedDB
export const loadModel = async (): Promise<{ model: tf.Sequential | null; metadata: ModelMetadata | null }> => {
  try {
    const model = await tf.loadLayersModel('indexeddb://vulnerability-model-v1') as tf.Sequential;
    const metadataStr = localStorage.getItem('ml-model-metadata');
    const metadata = metadataStr ? JSON.parse(metadataStr) : null;
    
    return { model, metadata };
  } catch (error) {
    console.warn('No saved model found:', error);
    return { model: null, metadata: null };
  }
};

// Prepare training data from dataset
export const prepareTrainingData = (
  dataset: Array<{ code: string; label: number }>
): TrainingData => {
  const features: number[][] = [];
  const labels: number[] = [];
  
  dataset.forEach((item) => {
    const extractedFeatures = extractFeatures(item.code);
    features.push(extractedFeatures);
    labels.push(item.label); // 1 for vulnerable, 0 for clean
  });
  
  return { features, labels };
};

// Get feature names for documentation
export const getFeatureNames = (): string[] => {
  return [
    'code_length',
    'line_count',
    'whitespace_count',
    'call_count',
    'delegatecall_count',
    'send_count',
    'transfer_count',
    'tx_origin_count',
    'assembly_count',
    'selfdestruct_count',
    'push_count',
    'pop_count',
    'delete_count',
    'msg_value_count',
    'block_timestamp_count',
    'block_number_count',
    'require_count',
    'assert_count',
    'modifier_count',
    'reentrancy_guard_count',
    'safemath_count',
    'only_owner_count',
    'only_role_count',
    'has_role_count',
    'non_reentrant_count',
    'if_statements',
    'for_loops',
    'while_loops',
    'return_statements',
    'assignments',
    'increments',
    'decrements',
    'external_keyword',
    'public_keyword',
    'payable_keyword',
    'brace_count',
    'paren_count',
    'total_complexity',
  ];
};





