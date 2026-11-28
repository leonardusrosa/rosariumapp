import type { DailyLiturgyData } from '../shared/liturgyTypes';
export function parseLiturgyHtml(html: string, date: string, sourceUrl: string): DailyLiturgyData;
export function parseFeedLiturgy(xml: string, date: string, sourceUrl: string): DailyLiturgyData | null;
export function isValidLiturgyDate(date: unknown): date is string;
export function fetchDailyLiturgy(date: string): Promise<DailyLiturgyData | null>;
