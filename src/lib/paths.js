// Astro provides BASE_URL during builds; Node checks can use the same deployment setting.
const configuredBase = import.meta.env?.BASE_URL ?? (typeof process !== 'undefined' ? process.env.SITE_BASE_PATH : undefined) ?? '/';
export const basePath = `/${configuredBase.replace(/^\/+|\/+$/g, '')}/`.replace(/\/+/g, '/');
export const withBase = (path = '') => basePath + String(path).replace(/^\/+/, '');
