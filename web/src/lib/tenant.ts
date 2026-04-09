/**
 * Sistema de resolución de tenant (multi-academia)
 *
 * Soporta 3 modos:
 * 1. Subdominio: einstein.academia-saas.com → slug = "einstein"
 * 2. Path: 123.45.67.89/t/einstein → slug = "einstein"
 * 3. Local dev: localhost:3000 → sin tenant (landing/admin)
 *
 * Configurar en .env.local:
 *   NEXT_PUBLIC_BASE_DOMAIN=academia-saas.com   (para subdominios)
 *   NEXT_PUBLIC_TENANT_MODE=subdomain|path      (default: auto-detect)
 */

export interface TenantInfo {
  slug: string;
  name: string;
  logoUrl?: string;
  id: string;
}

// Detecta el slug del tenant según la URL actual
export function detectTenantSlug(): string | null {
  if (typeof window === 'undefined') return null;

  const hostname = window.location.hostname;
  const pathname = window.location.pathname;
  const baseDomain = process.env.NEXT_PUBLIC_BASE_DOMAIN || '';
  const mode = process.env.NEXT_PUBLIC_TENANT_MODE || 'auto';

  // Mode: subdomain
  if (mode === 'subdomain' || (mode === 'auto' && baseDomain)) {
    if (hostname.endsWith(baseDomain) && hostname !== baseDomain && hostname !== `www.${baseDomain}`) {
      const sub = hostname.replace(`.${baseDomain}`, '');
      // Ignorar subdominios del sistema
      if (!['app', 'admin', 'api', 'www'].includes(sub)) {
        return sub;
      }
    }
  }

  // Mode: path - /t/{slug}/...
  if (mode === 'path' || mode === 'auto') {
    const match = pathname.match(/^\/t\/([a-z0-9-]+)/);
    if (match) return match[1];
  }

  return null;
}

// Genera la URL de login para un tenant
export function getTenantLoginUrl(slug: string): string {
  const baseDomain = process.env.NEXT_PUBLIC_BASE_DOMAIN || '';
  const mode = process.env.NEXT_PUBLIC_TENANT_MODE || 'auto';

  if (mode === 'subdomain' && baseDomain) {
    const protocol = window.location.protocol;
    return `${protocol}//${slug}.${baseDomain}/login`;
  }

  // Path mode
  return `/t/${slug}/login`;
}

// Genera la URL base del tenant para navegación interna
export function getTenantBasePath(slug: string | null): string {
  if (!slug) return '';
  const mode = process.env.NEXT_PUBLIC_TENANT_MODE || 'auto';
  const baseDomain = process.env.NEXT_PUBLIC_BASE_DOMAIN || '';

  if (mode === 'subdomain' && baseDomain) return ''; // No prefix needed in subdomain mode
  return `/t/${slug}`;
}

// Check if current URL is the main/admin domain
export function isMainDomain(): boolean {
  const slug = detectTenantSlug();
  return slug === null;
}
