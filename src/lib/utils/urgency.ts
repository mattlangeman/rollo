import type { Contact } from '$lib/types/contact';
import { CADENCE_DAYS } from '$lib/types/contact';

export type UrgencyLevel = 'on-track' | 'due-soon' | 'overdue';

/**
 * Get the effective due date, accounting for reminders.
 * If a reminder is set for a future date, use that date as the effective due.
 * This allows "Remind me in..." to either push back OR pull forward the due date.
 */
export function getEffectiveDueDate(contact: Contact): Date | null {
	if (!contact.nextDue) return null;

	const now = new Date();
	const snoozedUntil = contact.snoozedUntil;

	// If no reminder set or reminder has passed, use nextDue
	if (!snoozedUntil || snoozedUntil <= now) {
		return contact.nextDue;
	}

	// If reminder is set for the future, use it as the effective due date
	// This works for both "remind me later" and "remind me sooner" cases
	return snoozedUntil;
}

/**
 * Calculate days until effective due date (negative = overdue)
 */
export function daysUntilDue(contact: Contact): number | null {
	const effectiveDue = getEffectiveDueDate(contact);
	if (!effectiveDue) return null;
	const now = new Date();
	const diff = effectiveDue.getTime() - now.getTime();
	return Math.ceil(diff / (24 * 60 * 60 * 1000));
}

/**
 * Get urgency level for status dot colors
 */
export function getUrgencyLevel(contact: Contact): UrgencyLevel {
	const days = daysUntilDue(contact);
	if (days === null) return 'on-track';
	if (days < 0) return 'overdue';
	// "Due soon" = within 25% of cadence
	const cadenceDays = contact.cadence ? CADENCE_DAYS[contact.cadence] : 30;
	const threshold = Math.max(2, Math.floor(cadenceDays * 0.25));
	if (days <= threshold) return 'due-soon';
	return 'on-track';
}

/**
 * Calculate bubble size based on urgency
 * Returns a value between 0 and 1, where 1 = most urgent
 */
export function getUrgencyScore(contact: Contact): number {
	if (!contact.nextDue || !contact.cadence) return 0.5;

	const days = daysUntilDue(contact);
	if (days === null) return 0.5;

	const cadenceDays = CADENCE_DAYS[contact.cadence];

	// Score based on how overdue (or how close to due)
	// Overdue contacts get scores > 0.5, on-track get < 0.5
	if (days <= 0) {
		// Overdue: scale from 0.5 to 1 based on days overdue
		// Cap at 2x cadence = score of 1
		const overdueRatio = Math.min(Math.abs(days) / cadenceDays, 1);
		return 0.5 + overdueRatio * 0.5;
	} else {
		// Not yet due: scale from 0 to 0.5
		const dueRatio = Math.min(days / cadenceDays, 1);
		return 0.5 - dueRatio * 0.5;
	}
}

/**
 * Format "last contacted" as relative time
 */
export function formatLastContacted(date: Date | undefined): string {
	if (!date) return 'never';

	const now = new Date();
	const diff = now.getTime() - date.getTime();
	const days = Math.floor(diff / (24 * 60 * 60 * 1000));

	if (days === 0) return 'today';
	if (days === 1) return 'yesterday';
	if (days < 7) return `${days} days ago`;
	if (days < 14) return '1 week ago';
	if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
	if (days < 60) return '1 month ago';
	if (days < 365) return `${Math.floor(days / 30)} months ago`;
	return `${Math.floor(days / 365)} year${Math.floor(days / 365) > 1 ? 's' : ''} ago`;
}
