import { browser } from '$app/environment';
import type { Contact, ContactLog, ContactMethod, Cadence, ContactState } from '$lib/types/contact';
import { CADENCE_DAYS } from '$lib/types/contact';
import { storage } from '$lib/persistence';

function generateId(): string {
	return crypto.randomUUID();
}

function computeNextDue(lastContacted: Date | undefined, cadence: Cadence): Date {
	const base = lastContacted ? new Date(lastContacted) : new Date();
	const days = CADENCE_DAYS[cadence];
	return new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
}

class ContactsStore {
	contacts = $state<Contact[]>([]);

	#save() {
		const data = storage.load();
		storage.save({ ...data, contacts: this.contacts });
	}

	// Call this once in onMount to load from storage
	init(): void {
		if (browser && this.contacts.length === 0) {
			const data = storage.load();
			if (data.contacts.length > 0) {
				this.contacts = data.contacts;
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

	logContact(
		id: string,
		options: {
			isContact?: boolean;
			method?: ContactMethod;
			note?: string;
			date?: Date;
		} = {}
	): void {
		const { isContact = true, method, note, date } = options;
		const log: ContactLog = {
			id: generateId(),
			date: date ?? new Date(),
			isContact,
			method: isContact ? method : undefined,
			note
		};
		this.contacts = this.contacts.map((c) => {
			if (c.id !== id) return c;
			const updatedHistory = [...c.contactHistory, log];
			// Sort by date
			updatedHistory.sort((a, b) => a.date.getTime() - b.date.getTime());

			// Only update lastContacted if this is an actual contact
			const updated: Contact = {
				...c,
				contactHistory: updatedHistory
			};

			if (isContact) {
				// Recalculate lastContacted from most recent contact entry
				// Backwards compat: if isContact is undefined but has method, treat as contact
				const contacts = updatedHistory.filter((h) => h.isContact ?? (h.method !== undefined));
				if (contacts.length > 0) {
					updated.lastContacted = contacts[contacts.length - 1].date;
					updated.skipCount = 0;
					if (updated.cadence) {
						updated.nextDue = computeNextDue(updated.lastContacted, updated.cadence);
					}
				}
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
			// Only hide if reminder is a true snooze (later than nextDue)
			// If reminder is earlier than nextDue, show the contact (it's a "remind me sooner")
			if (c.snoozedUntil && c.snoozedUntil > now) {
				// Only hide if snoozedUntil is pushing back the due date
				if (!c.nextDue || c.snoozedUntil > c.nextDue) {
					return false;
				}
			}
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
		storage.clear();
	}
}

export const contactsStore = new ContactsStore();
