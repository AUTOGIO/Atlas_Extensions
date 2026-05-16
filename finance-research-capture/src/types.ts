export type FinanceClassification =
  | "macro"
  | "brazil"
  | "commodities"
  | "equities"
  | "currency"
  | "risk";

export interface FinanceCaptureInput {
  title: string;
  sourceDomain: string;
  url: string;
  capturedAtISO: string;
  classification: FinanceClassification;
  tags: string;
  thesis: string;
  keyFacts: string;
  risks: string;
  followUp: string;
  analystNote: string;
}

export interface FinanceSettings {
  fallbackDownloadSubpath: string;
  vaultWritingSubfolder: string;
  obsidianVaultPathHint: string;
}

export const STORAGE_KEY_SETTINGS = "frc:v1_settings";
