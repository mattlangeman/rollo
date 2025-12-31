/**
 * Persistence layer types for versioned data storage
 */

import type { Contact, Tag } from '$lib/types/contact';

// Current schema version - increment when data structure changes
export const CURRENT_SCHEMA_VERSION = 2;

// The actual app data
export interface AppData {
	contacts: Contact[];
	tags: Tag[];
}

// Versioned envelope that wraps all stored data
export interface StorageEnvelope {
	version: number;
	data: AppData;
	lastModified: string; // ISO date string
	// Future: could add deviceId, syncToken, etc.
}

// Migration function signature
export type MigrationFn = (data: unknown) => unknown;

// Migration definition
export interface Migration {
	version: number; // The version this migration upgrades TO
	migrate: MigrationFn;
	description: string;
}
