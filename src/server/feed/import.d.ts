export interface FeedImportResult {
  ok: true;
  storeDir: string;
  generated_at: string | null;
  accounts: number;
  campaigns: number;
  campaign_day: Record<string, number>;
  ids_without_data: unknown[];
}

export function importFeed(options?: {
  storeDir?: string;
  feedDir?: string;
  source?: { read: (path: string) => Buffer };
}): Promise<FeedImportResult>;

export function loadImportedFeed(storeDir?: string): {
  state: Record<string, unknown>;
  accounts: Record<string, string>[];
  campaigns: Record<string, string>[];
  campaign_day: Record<string, Record<string, string>[]>;
} | null;
