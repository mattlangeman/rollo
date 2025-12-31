/**
 * Persistence module - versioned data storage with migrations
 *
 * Usage:
 *   import { storage } from '$lib/persistence';
 *   const data = storage.load();
 *   storage.save(data);
 *
 * For debugging:
 *   import { getStorageInfo } from '$lib/persistence';
 *   console.log(getStorageInfo()); // { key, version, schemaVersion }
 */

export * from './types';
export * from './storage';
export { runMigrations, detectVersion, migrations } from './migrations';

// Convenience namespace
import * as storage from './storage';
export { storage };
