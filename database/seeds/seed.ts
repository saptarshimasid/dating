/**
 * VYBEME Standalone Seed Runner (Development Only)
 * Run when PostgreSQL is configured via `DATABASE_URL`.
 * Note: The NestJS API also auto-seeds realistic development fixtures in local
 * dev-persistence mode when PostgreSQL is not attached.
 */
import { BRAND, INTERESTS_CATALOG, LANGUAGES_CATALOG } from '../packages/config/src';

console.log(`[VYBEME Seed] ${BRAND.name} — "${BRAND.tagline}"`);
console.log(`- ${INTERESTS_CATALOG.length} canonical interests ready`);
console.log(`- ${LANGUAGES_CATALOG.length} canonical languages ready`);
console.log(`- To seed PostgreSQL directly, configure DATABASE_URL and run Prisma client seed.`);
console.log(`- Local dev API auto-seeds users, creators, agencies, gifts, streams, party rooms, feed posts, reports & tickets on first boot.`);
