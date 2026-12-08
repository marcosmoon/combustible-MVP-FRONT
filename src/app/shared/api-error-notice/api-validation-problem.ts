export interface ApiValidationProblem {
  title?: string;
  detail?: string;
  errors?: Record<string, string[]>;
}
