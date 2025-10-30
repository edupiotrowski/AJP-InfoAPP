
export enum ProcessingMode {
  FAST = 'FAST',
  SMART = 'SMART',
  DEEP_THINK = 'DEEP_THINK',
}

export interface AnalysisResult {
  marca: string | null;
  modelo: string | null;
  servico: string | null;
  qualidade: string | null;
}

export interface Quote {
  device: string;
  service: string;
  quality: string;
  partPrice: number;
  laborCost: number;
  total: number;
}
