import type { User } from '@supabase/supabase-js';
export function authenticate(headers: {authorization?: string}): Promise<User | null>;
export function owns(user: User | null, claimed: unknown): boolean;
export function signInByUsername(storage: {getUserProfileByUsername(username: string): Promise<{email: string} | undefined>}, username: unknown, password: unknown): Promise<{access_token: string; refresh_token: string} | null>;
