import { browser } from '$app/environment';
import type { Contact, ContactLog, ContactMethod, Cadence, ContactState } from '$lib/types/contact';
import { CADENCE_DAYS } from '$lib/types/contact';

const STORAGE_KEY = 'rollo_contacts';

function generateId(): string {
	return crypto.randomUUID();
}

function computeNextDue(lastContacted: Date | undefined, cadence: Cadence): Date {
	const base = lastContacted ? new Date(lastContacted) : new Date();
	const days = CADENCE_DAYS[cadence];
	return new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
}

function reviveDates(contact: Contact): Contact {
	return {
		...contact,
		lastContacted: contact.lastContacted ? new Date(contact.lastContacted) : undefined,
		nextDue: contact.nextDue ? new Date(contact.nextDue) : undefined,
		snoozedUntil: contact.snoozedUntil ? new Date(contact.snoozedUntil) : undefined,
		contactHistory: contact.contactHistory.map((log) => ({
			...log,
			date: new Date(log.date)
		}))
	};
}

function loadFromStorage(): Contact[] {
	if (!browser) return [];
	const stored = localStorage.getItem(STORAGE_KEY);
	if (!stored) return [];
	try {
		const parsed = JSON.parse(stored) as Contact[];
		return parsed.map(reviveDates);
	} catch {
		return [];
	}
}

function saveToStorage(contacts: Contact[]): void {
	if (!browser) return;
	localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
}

class ContactsStore {
	contacts = $state<Contact[]>([]);

	#save() {
		saveToStorage(this.contacts);
	}

	// Call this once in onMount to load from localStorage
	init(): void {
		if (browser && this.contacts.length === 0) {
			const stored = loadFromStorage();
			if (stored.length > 0) {
				this.contacts = stored;
			}
		}
	}

	get all(): Contact[] {
		return this.contacts;
	}

	get active(): Contact[] {
		return this.contacts.filter((c) => c.state === 'active');
	}

	get someday(): Contact[] {
		return this.contacts.filter((c) => c.state === 'someday');
	}

	get pool(): Contact[] {
		return this.contacts.filter((c) => c.state === 'pool');
	}

	getById(id: string): Contact | undefined {
		return this.contacts.find((c) => c.id === id);
	}

	add(
		data: Omit<Contact, 'id' | 'skipCount' | 'contactHistory'> &
			Partial<Pick<Contact, 'skipCount' | 'contactHistory'>>
	): Contact {
		const contact: Contact = {
			...data,
			id: generateId(),
			skipCount: data.skipCount ?? 0,
			contactHistory: data.contactHistory ?? [],
			nextDue: data.cadence ? computeNextDue(data.lastContacted, data.cadence) : undefined
		};
		this.contacts = [...this.contacts, contact];
		this.#save();
		return contact;
	}

	update(id: string, updates: Partial<Omit<Contact, 'id'>>): void {
		this.contacts = this.contacts.map((c) => {
			if (c.id !== id) return c;
			const updated = { ...c, ...updates };
			if (updates.cadence || updates.lastContacted !== undefined) {
				if (updated.cadence) {
					updated.nextDue = computeNextDue(updated.lastContacted, updated.cadence);
				}
			}
			return updated;
		});
		this.#save();
	}

	delete(id: string): void {
		this.contacts = this.contacts.filter((c) => c.id !== id);
		this.#save();
	}

	logContact(id: string, method?: ContactMethod, note?: string): void {
		const log: ContactLog = {
			id: generateId(),
			date: new Date(),
			method,
			note
		};
		this.contacts = this.contacts.map((c) => {
			if (c.id !== id) return c;
			const updated: Contact = {
				...c,
				lastContacted: log.date,
				skipCount: 0,
				contactHistory: [...c.contactHistory, log]
			};
			if (updated.cadence) {
				updated.nextDue = computeNextDue(log.date, updated.cadence);
			}
			return updated;
		});
		this.#save();
	}

	dismiss(id: string): void {
		this.contacts = this.contacts.map((c) => {
			if (c.id !== id) return c;
			const newSkipCount = c.skipCount + 1;
			let snoozedUntil: Date | undefined;
			if (c.state === 'active' && c.cadence) {
				const halfCadenceDays = CADENCE_DAYS[c.cadence] / 2;
				snoozedUntil = new Date(Date.now() + halfCadenceDays * 24 * 60 * 60 * 1000);
			}
			return { ...c, skipCount: newSkipCount, snoozedUntil };
		});
		this.#save();
	}

	snooze(id: string, days: number): void {
		this.contacts = this.contacts.map((c) => {
			if (c.id !== id) return c;
			return {
				...c,
				skipCount: c.skipCount + 1,
				snoozedUntil: new Date(Date.now() + days * 24 * 60 * 60 * 1000)
			};
		});
		this.#save();
	}

	changeState(id: string, newState: ContactState, cadence?: Cadence): void {
		this.contacts = this.contacts.map((c) => {
			if (c.id !== id) return c;
			const updated: Contact = { ...c, state: newState };
			if (newState === 'active' && cadence) {
				updated.cadence = cadence;
				updated.nextDue = computeNextDue(c.lastContacted, cadence);
			}
			if (newState !== 'active') {
				updated.cadence = undefined;
				updated.nextDue = undefined;
			}
			return updated;
		});
		this.#save();
	}

	getBubbleContacts(count: number = 6): Contact[] {
		const now = new Date();

		const available = this.contacts.filter((c) => {
			if (c.state !== 'active') return false;
			if (c.snoozedUntil && c.snoozedUntil > now) return false;
			return true;
		});

		const sorted = [...available].sort((a, b) => {
			const aDue = a.nextDue?.getTime() ?? 0;
			const bDue = b.nextDue?.getTime() ?? 0;
			return aDue - bDue;
		});

		const urgentCount = Math.ceil(count * 0.7);
		const randomCount = count - urgentCount;

		const urgent = sorted.slice(0, urgentCount);
		const rest = sorted.slice(urgentCount);

		const shuffled = [...rest].sort(() => Math.random() - 0.5);
		const random = shuffled.slice(0, randomCount);

		return [...urgent, ...random];
	}

	loadSampleData(sampleContacts: Contact[]): void {
		this.contacts = sampleContacts;
		this.#save();
	}

	clear(): void {
		this.contacts = [];
		this.#save();
	}
}

export const contactsStore = new ContactsStore();
