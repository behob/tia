import { resolve } from 'node:path';
import { seedMedia } from './media-fixture.mjs';

// Only targets Wrangler's local development persistence, never a remote bucket.
if (!process.argv[2]) throw Error('Pass the path to the original designs directory');
process.env.SHOP_DESIGN_DIR = resolve(process.argv[2]);
await seedMedia('.wrangler/state');
