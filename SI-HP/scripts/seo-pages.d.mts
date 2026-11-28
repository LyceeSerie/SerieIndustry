import type { Plugin } from 'vite'
export function escapeHtml(value: unknown): string
export function createSeoPages(data: unknown, options?: {test?:boolean}): Map<string,string>
export function seoPages(options?: {test?:boolean}): Plugin
