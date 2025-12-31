/**
 * Storage adapter for persisting app data
 *
 * Currently uses localStorage, but designed to be swapped for Pocketbase or other backends.
 * All persistence goes through this module.
 */

import { browser } from '$app/environment';
import type { StorageEnvelope, AppData } from './types';
import { CURRENT_SCHEMA_VERSION } from './types';
import { runMigrations, detectVersion } from './migrations';

const STORAGE_KEY = 'rollo_data';

// For debugging - expose current version
export function getStorageInfo(): { key: string; version: number; schemaVersion: number } {
	return {
		key: STORAGE_KEY,
		version: detectVersion(getRawData()),
		schemaVersion: CURRENT_SCHEMA_VERSION
	};
}

/**
 * Get raw data from storage without any processing
 * Useful for debugging and migration detection
 */
function getRawData(): unknown {
	if (!browser) return null;

	const stored = localStorage.getItem(STORAGE_KEY);
	if (!stored) {
		// Check for legacy key (old format)
		const legacy = localStorage.getItem('rollo_contacts');
		if (legacy) {
			try {
				return JSON.parse(legacy);
			} catch {
				return null;
			}
		}
		return null;
	}

	try {
		return JSON.parse(stored);
	} catch {
		return null;
	}
}

/**
 * Load data from storage, running any necessary migrations
 */
export function load(): AppData {
	if (!browser) {
		return { contacts: [], tags: [] };
	}

	const raw = getRawData();

	// If no data exists, return empty
	if (!raw) {
		return { contacts: [], tags: [] };
	}

	// Run migrations to bring data up to current version
	const migrated = runMigrations(raw, CURRENT_SCHEMA_VERSION);

	// If we migrated from legacy format, save in new format and clean up
	const detectedVersion = detectVersion(raw);
	if (detectedVersion < CURRENT_SCHEMA_VERSION) {
		console.log(`[Storage] Migrated data from v${detectedVersion} to v${CURRENT_SCHEMA_VERSION}`);
		saveEnvelope(migrated);

		// Clean up legacy key if it existed
		const legacyKey = 'rollo_contacts';
		if (localStorage.getItem(legacyKey)) {
			console.log('[Storage] Removing legacy storage key');
			localStorage.removeItem(legacyKey);
		}
	}

	return migrated.data;
}

/**
 * Save data to storage
 */
export function save(data: AppData): void {
	if (!browser) return;

	const envelope: StorageEnvelope = {
		version: CURRENT_SCHEMA_VERSION,
		data,
		lastModified: new Date().toISOString()
	};

	saveEnvelope(envelope);
}

/**
 * Internal: save the full envelope
 */
function saveEnvelope(envelope: StorageEnvelope): void {
	if (!browser) return;
	localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
}

/**
 * Clear all stored data (for testing/reset)
 */
export function clear(): void {
	if (!browser) return;
	localStorage.removeItem(STORAGE_KEY);
	localStorage.removeItem('rollo_contacts'); // Also clear legacy
}

/**
 * Export data for backup
 */
export function exportData(): string {
	if (!browser) return '{}';

	const data = load();
	const envelope: StorageEnvelope = {
		version: CURRENT_SCHEMA_VERSION,
		data,
		lastModified: new Date().toISOString()
	};

	return JSON.stringify(envelope, null, 2);
}

/**
 * Import data from backup
 * Runs migrations if importing older format
 */
export function importData(jsonString: string): { success: boolean; message: string } {
	if (!browser) {
		return { success: false, message: 'Cannot import in non-browser environment' };
	}

	try {
		const parsed = JSON.parse(jsonString);
		const migrated = runMigrations(parsed, CURRENT_SCHEMA_VERSION);
		saveEnvelope(migrated);
		return {
			success: true,
			message: `Imported ${migrated.data.contacts.length} contacts`
		};
	} catch (e) {
		return {
			success: false,
			message: `Import failed: ${e instanceof Error ? e.message : 'Unknown error'}`
		};
	}
}
