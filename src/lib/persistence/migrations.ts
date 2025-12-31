/**
 * Data migrations for schema versioning
 *
 * Each migration upgrades data FROM the previous version TO its version number.
 * Migrations are run sequentially in order.
 *
 * IMPORTANT: Never modify existing migrations! Only add new ones.
 * Old migrations must remain forever to support upgrading from any historical version.
 */

import type { Migration, StorageEnvelope, AppData } from './types';
import type { Contact, ContactLog } from '$lib/types/contact';

// Helper to revive dates from JSON (moved from contacts store)
function reviveDates(contact: Contact): Contact {
	return {
		...contact,
		lastContacted: contact.lastContacted ? new Date(contact.lastContacted) : undefined,
		nextDue: contact.nextDue ? new Date(contact.nextDue) : undefined,
		snoozedUntil: contact.snoozedUntil ? new Date(contact.snoozedUntil) : undefined,
		contactHistory: (contact.contactHistory || []).map((log) => ({
			...log,
			date: new Date(log.date)
		}))
	};
}

/**
 * Migration registry - add new migrations here
 *
 * Version history:
 * - v0: Raw Contact[] array (pre-versioning, legacy format)
 * - v1: Initial versioned format with StorageEnvelope wrapper
 */
export const migrations: Migration[] = [
	{
		version: 1,
		description: 'Initial versioned format - wrap raw contacts array in envelope',
		migrate: (data: unknown): StorageEnvelope => {
			// Handle completely empty/null data
			if (!data) {
				return {
					version: 1,
					data: { contacts: [] },
					lastModified: new Date().toISOString()
				};
			}

			// If it's already a versioned envelope, just return it
			if (typeof data === 'object' && data !== null && 'version' in data) {
				return data as StorageEnvelope;
			}

			// Handle v0 format: raw Contact[] array
			if (Array.isArray(data)) {
				const contacts = data.map(reviveDates);
				return {
					version: 1,
					data: { contacts },
					lastModified: new Date().toISOString()
				};
			}

			// Unknown format - start fresh but log warning
			console.warn('[Migration v1] Unknown data format, starting fresh:', typeof data);
			return {
				version: 1,
				data: { contacts: [] },
				lastModified: new Date().toISOString()
			};
		}
	},
	{
		version: 2,
		description: 'Add tags array to app data',
		migrate: (data: unknown): StorageEnvelope => {
			const envelope = data as StorageEnvelope;
			return {
				...envelope,
				version: 2,
				data: {
					...envelope.data,
					tags: [] // Initialize empty tags array
				}
			};
		}
	}
];

/**
 * Run all necessary migrations to bring data up to current version
 */
export function runMigrations(rawData: unknown, targetVersion: number): StorageEnvelope {
	// Determine current version
	let currentVersion = 0;
	if (rawData && typeof rawData === 'object' && 'version' in rawData) {
		currentVersion = (rawData as StorageEnvelope).version;
	}

	// If already at target version, just ensure dates are revived
	if (currentVersion === targetVersion && rawData) {
		const envelope = rawData as StorageEnvelope;
		return {
			...envelope,
			data: {
				...envelope.data,
				contacts: envelope.data.contacts.map(reviveDates)
			}
		};
	}

	console.log(`[Migrations] Upgrading from v${currentVersion} to v${targetVersion}`);

	// Get migrations needed (filter to those > currentVersion and <= targetVersion)
	const neededMigrations = migrations
		.filter((m) => m.version > currentVersion && m.version <= targetVersion)
		.sort((a, b) => a.version - b.version);

	// Run migrations sequentially
	let data: unknown = rawData;
	for (const migration of neededMigrations) {
		console.log(`[Migration] Running v${migration.version}: ${migration.description}`);
		data = migration.migrate(data);
	}

	// Final date revival for safety
	const result = data as StorageEnvelope;
	return {
		...result,
		data: {
			...result.data,
			contacts: result.data.contacts.map(reviveDates)
		}
	};
}

/**
 * Detect the version of raw data from storage
 */
export function detectVersion(data: unknown): number {
	if (!data) return 0;
	if (Array.isArray(data)) return 0; // Raw array = v0
	if (typeof data === 'object' && 'version' in data) {
		return (data as StorageEnvelope).version;
	}
	return 0;
}
