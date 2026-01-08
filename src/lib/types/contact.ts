export type ContactState = 'pool' | 'someday' | 'active';

// Tag colors - Trello-like palette
export type TagColor = 'red' | 'orange' | 'yellow' | 'green' | 'teal' | 'blue' | 'purple' | 'pink' | 'gray';

export interface Tag {
	id: string;
	name: string;
	color: TagColor;
}

export const TAG_COLORS: Record<TagColor, { bg: string; text: string }> = {
	red: { bg: 'bg-red-100', text: 'text-red-700' },
	orange: { bg: 'bg-orange-100', text: 'text-orange-700' },
	yellow: { bg: 'bg-yellow-100', text: 'text-yellow-700' },
	green: { bg: 'bg-green-100', text: 'text-green-700' },
	teal: { bg: 'bg-teal-100', text: 'text-teal-700' },
	blue: { bg: 'bg-blue-100', text: 'text-blue-700' },
	purple: { bg: 'bg-purple-100', text: 'text-purple-700' },
	pink: { bg: 'bg-pink-100', text: 'text-pink-700' },
	gray: { bg: 'bg-stone-100', text: 'text-stone-700' }
};

export type Cadence = 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export type ContactMethod = 'call' | 'text' | 'email' | 'in-person' | 'video' | 'other';

export type PendingAction = 'follow-up' | 'thank-you' | 'reach-out';

// Age storage options - supports exact date, year only, or age-as-of
export interface AgeInfo {
	birthDate?: string; // "2017-03-15" - full precision, enables birthday reminders
	birthYear?: number; // 2017 - year only (may be off by one year)
	ageAsOf?: {
		// "around 8" as of when entered
		age: number;
		asOfDate: string; // ISO date when the age was recorded
	};
}

// Custom field for user-defined data
export interface CustomField {
	label: string;
	value: string;
}

// Available fields for relationships - each relationship can have any combination
export interface RelationshipFields extends AgeInfo {
	name: string;
	notes?: string;
	occupation?: string; // Job, school, activities
	linkedContactId?: string; // If expanded to a full contact
	customFields?: CustomField[]; // User-defined fields
}

// Kid - defaults to showing age, notes
export interface Kid extends RelationshipFields {}

// Partner - defaults to showing notes, occupation
export interface Partner extends RelationshipFields {}

// Relationship types for linking contacts together
export type RelationshipType = 'child' | 'partner' | 'parent' | 'sibling' | 'friend' | 'colleague';

export interface Relationship {
	contactId: string; // Links to another Contact
	type: RelationshipType;
	notes?: string; // Relationship-specific notes, e.g., "Met through Sarah"
}

export interface ContactLog {
	id: string;
	date: Date;
	isContact?: boolean; // true = counts toward lastContacted, false/undefined = just a note
	method?: ContactMethod; // only relevant when isContact is true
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

	// Personal details (relationship context)
	partner?: Partner; // structured partner data with flexible fields
	kids?: Kid[]; // structured kid data with flexible age tracking
	pets?: string[]; // e.g., ["Max the dog"]
	work?: string; // e.g., "Product lead at Stripe"
	location?: string; // e.g., "SF" or "Seattle, WA"
	howWeMet?: string; // e.g., "College roommate"
	preferredMethod?: ContactMethod;

	// Metadata
	tags?: string[];
	notes?: string; // Freeform persistent notes

	// Linked relationships (for future use)
	relationships?: Relationship[];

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
