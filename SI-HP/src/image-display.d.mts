export type ImagePurpose = 'list' | 'icon' | 'card' | 'logo' | 'preview' | 'photo'
export function imageDisplayUrl(value: string | undefined, purpose?: ImagePurpose): string
