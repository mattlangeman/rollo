export type ContactState = 'pool' | 'someday' | 'active';

export type Cadence = 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export type ContactMethod = 'call' | 'text' | 'email' | 'in-person' | 'video' | 'other';

export type PendingAction = 'follow-up' | 'thank-you' | 'reach-out';

export interface ContactLog {
	id: string;
	date: Date;
	method?: ContactMethod;
	note?: string;
}

export interface Contact {
	id: string;
	name: string;
	photo?: string;
	state: ContactState;

	// Active state properties
	cadence?: Cadence;
	lastContacted?: Date;
	nextDue?: Date; // computed from cadence + lastContacted

	// Temporary states
	snoozedUntil?: Date;
	pendingAction?: PendingAction;

	// Skip tracking (resets on actual contact)
	skipCount: number;

	// Metadata
	tags?: string[];
	notes?: string;

	// Source tracking
	source: 'device' | 'manual';
	deviceContactId?: string;

	// Contact history
	contactHistory: ContactLog[];
}

// Cadence in days for calculations
export const CADENCE_DAYS: Record<Cadence, number> = {
	weekly: 7,
	monthly: 30,
	quarterly: 90,
	yearly: 365
};
