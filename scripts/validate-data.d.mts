export interface DataValidationSummary {
  topicCount: number;
  totalWords: number;
}

export function validateDataDirectory(dataDir: string): DataValidationSummary;
