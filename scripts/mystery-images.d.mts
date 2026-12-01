import type { Buffer } from 'node:buffer';
export function isMysterySource(name: string): boolean;
export function isMysteryBuildAsset(name: string): boolean;
export function readWebpDimensions(bytes: Buffer): { width: number; height: number };
