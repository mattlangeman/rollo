import type { Kid } from '$lib/types/contact';

/**
 * Calculate a kid's current age from their stored data.
 * Returns undefined if no age data available.
 */
export function calculateKidAge(kid: Kid): number | undefined {
	const now = new Date();
	const currentYear = now.getFullYear();

	// If we have an exact birth date, calculate precise age
	if (kid.birthDate) {
		const birth = new Date(kid.birthDate);
		let age = currentYear - birth.getFullYear();
		// Adjust if birthday hasn't happened yet this year
		const monthDiff = now.getMonth() - birth.getMonth();
		if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
			age--;
		}
		return age;
	}

	// If we have birth year, calculate approximate age
	if (kid.birthYear) {
		return currentYear - kid.birthYear;
	}

	// If we have "age as of" data, calculate current age
	if (kid.ageAsOf) {
		const asOfDate = new Date(kid.ageAsOf.asOfDate);
		const yearsSince = currentYear - asOfDate.getFullYear();
		return kid.ageAsOf.age + yearsSince;
	}

	return undefined;
}

/**
 * Format a kid for display: "Emma (7)"
 */
export function formatKidDisplay(kid: Kid): string {
	const age = calculateKidAge(kid);
	if (age !== undefined) {
		return `${kid.name} (${age})`;
	}
	return kid.name;
}

/**
 * Format multiple kids for display: "Emma (7), Jack (4)"
 */
export function formatKidsDisplay(kids: Kid[]): string {
	return kids.map(formatKidDisplay).join(', ');
}

/**
 * Parse user input string into a Kid object.
 * Supports formats:
 * - "Emma" - name only
 * - "Emma, 7" or "Emma (7)" - name with current age
 * - "Emma, 2017" or "Emma (2017)" - name with birth year
 * - "Emma, March 2017" or "Emma (March 2017)" - name with birth month/year
 * - "Emma, 2017-03-15" or "Emma (2017-03-15)" - name with full date
 */
export function parseKidInput(input: string): Kid {
	const trimmed = input.trim();

	// Try to extract name and age/year info
	// Match "Emma (7)" or "Emma (2017)" - parentheses format
	const parenMatch = trimmed.match(/^(.+?)\s*\((.+?)\)\s*$/);
	if (parenMatch) {
		const name = parenMatch[1].trim();
		const ageInfo = parenMatch[2].trim();
		const parsed = parseAgeInfo(name, ageInfo);
		if (parsed) return parsed;
	}

	// Match "Emma, 7" or "Emma, 2017" - comma format
	const commaMatch = trimmed.match(/^([^,]+),\s*(.+)$/);
	if (commaMatch) {
		const name = commaMatch[1].trim();
		const ageInfo = commaMatch[2].trim();
		const parsed = parseAgeInfo(name, ageInfo);
		if (parsed) return parsed;
	}

	// Just a name, no age info
	return { name: trimmed };
}

function parseAgeInfo(name: string, ageInfo: string): Kid | null {

	// Check if it's a full ISO date (YYYY-MM-DD)
	if (/^\d{4}-\d{2}-\d{2}$/.test(ageInfo)) {
		return { name, birthDate: ageInfo };
	}

	// Check if it's a month + year like "March 2017" or "Mar 2017"
	const monthYearMatch = ageInfo.match(/^([a-zA-Z]+)\s+(\d{4})$/);
	if (monthYearMatch) {
		const monthStr = monthYearMatch[1];
		const year = parseInt(monthYearMatch[2], 10);
		const monthIndex = parseMonth(monthStr);
		if (monthIndex !== -1 && year >= 1900 && year <= new Date().getFullYear()) {
			// Create a date on the 1st of that month
			const date = new Date(year, monthIndex, 1);
			return { name, birthDate: date.toISOString().split('T')[0] };
		}
	}

	// Check if it's just a year (4 digits, reasonable range for a birth year)
	const yearOnly = parseInt(ageInfo, 10);
	if (/^\d{4}$/.test(ageInfo) && yearOnly >= 1900 && yearOnly <= new Date().getFullYear()) {
		return { name, birthYear: yearOnly };
	}

	// Check if it's a small number (age)
	const age = parseInt(ageInfo, 10);
	if (!isNaN(age) && age >= 0 && age < 120) {
		return {
			name,
			ageAsOf: {
				age,
				asOfDate: new Date().toISOString().split('T')[0]
			}
		};
	}

	// Couldn't parse age info
	return null;
}

/**
 * Parse month string to month index (0-11)
 */
function parseMonth(monthStr: string): number {
	const months = [
		'january',
		'february',
		'march',
		'april',
		'may',
		'june',
		'july',
		'august',
		'september',
		'october',
		'november',
		'december'
	];
	const shortMonths = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

	const lower = monthStr.toLowerCase();
	const idx = months.indexOf(lower);
	if (idx !== -1) return idx;

	const shortIdx = shortMonths.indexOf(lower);
	if (shortIdx !== -1) return shortIdx;

	return -1;
}

/**
 * Parse a comma-separated string of kids into Kid objects.
 * e.g., "Emma (7), Jack (4)" -> [Kid, Kid]
 */
export function parseKidsInput(input: string): Kid[] {
	if (!input.trim()) return [];

	// Split by comma, but be careful about commas inside parentheses
	const kids: Kid[] = [];
	let current = '';
	let parenDepth = 0;

	for (const char of input) {
		if (char === '(') {
			parenDepth++;
			current += char;
		} else if (char === ')') {
			parenDepth--;
			current += char;
		} else if (char === ',' && parenDepth === 0) {
			if (current.trim()) {
				kids.push(parseKidInput(current.trim()));
			}
			current = '';
		} else {
			current += char;
		}
	}

	if (current.trim()) {
		kids.push(parseKidInput(current.trim()));
	}

	return kids;
}

/**
 * Convert kids array to editable string for the input field.
 * Displays current calculated ages.
 */
export function kidsToEditString(kids: Kid[]): string {
	return kids.map(formatKidDisplay).join(', ');
}

/**
 * Merge new parsed kid data with existing kid data.
 * Preserves notes and linkedContactId from existing kid.
 */
export function mergeKidData(existing: Kid, parsed: Partial<Kid>): Kid {
	return {
		...existing,
		...parsed,
		// Always preserve these fields from existing
		notes: existing.notes,
		linkedContactId: existing.linkedContactId
	};
}

/**
 * Create a new kid from quick-add input, optionally with notes.
 */
export function createKid(input: string, notes?: string): Kid {
	const kid = parseKidInput(input);
	if (notes) {
		kid.notes = notes;
	}
	return kid;
}
