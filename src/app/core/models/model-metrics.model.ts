import { FeatureSymbol } from '../config/feature-definitions';

export interface ConfusionMatrix {
  tp: number;
  fp: number;
  fn: number;
  tn: number;
  total: number;
}

export interface EvaluationMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  specificity: number;
  falsePositiveRate: number;
  falseNegativeRate: number;
}

export interface CostHistoryPoint {
  epoch: number;
  cost: number;
}

export interface LearnedParameterRow {
  symbol: FeatureSymbol;
  key: string;
  name: string;
  weight: number;
  mean: number;
  stdDev: number;
  direction: 'phishing' | 'legitimate' | 'neutral';
}

export interface ModelMetricsResponse {
  datasetName: string;
  totalCleanedRecords: number;
  trainRecords: number;
  testRecords: number;
  threshold: number;
  confusionMatrix: ConfusionMatrix;
  metrics: EvaluationMetrics;
  trainedAt: string;
}

export interface ModelParametersResponse {
  bias: number;
  learningRate: number;
  maxEpochs: number;
  epochsCompleted: number;
  tolerance: number;
  trainSize: number;
  testSize: number;
  featureCount: number;
  parameters: LearnedParameterRow[];
  costHistory: CostHistoryPoint[];
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  service: string;
  modelLoaded: boolean;
  timestamp: string;
}
