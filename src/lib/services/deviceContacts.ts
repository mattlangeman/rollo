/**
 * Device Contacts Service
 *
 * Abstracts the @capacitor-community/contacts plugin for accessing
 * native device contacts. Handles permission requests and provides
 * a clean interface for searching contacts.
 */

import { Capacitor, registerPlugin } from '@capacitor/core';
import { Contacts } from '@capacitor-community/contacts';

// Local plugin for opening contacts and URLs in native app
interface ContactOpenerPlugin {
	openContact(options: { contactId: string }): Promise<void>;
	openUrl(options: { url: string }): Promise<void>;
}

const ContactOpener = registerPlugin<ContactOpenerPlugin>('ContactOpener');

// Export for use in other files
export { ContactOpener };

export interface DeviceContact {
	contactId: string;
	displayName: string;
	photoThumbnail?: string; // Complete data URL (data:image/jpeg;base64,...)
	phoneNumbers?: { number: string; label?: string }[];
	emails?: { address: string; label?: string }[];
}

export type PermissionStatus = 'granted' | 'denied' | 'prompt' | 'unavailable';

/**
 * Normalize permission status from Capacitor plugin
 * Android can return 'prompt-with-rationale' which we treat as 'prompt'
 */
function normalizePermissionStatus(status: string): PermissionStatus {
	console.log('[DeviceContacts] Raw permission status:', status);

	if (status === 'granted') return 'granted';
	if (status === 'denied') return 'denied';
	if (status === 'prompt' || status === 'prompt-with-rationale') return 'prompt';

	// Unknown status - treat as prompt to allow retry
	console.warn('[DeviceContacts] Unknown permission status:', status);
	return 'prompt';
}

class DeviceContactsService {
	private cachedContacts: DeviceContact[] | null = null;
	private permissionStatus: PermissionStatus = 'prompt';

	/**
	 * Check if device contacts are available (native platform)
	 */
	isAvailable(): boolean {
		const available = Capacitor.isNativePlatform();
		console.log('[DeviceContacts] isAvailable:', available);
		return available;
	}

	/**
	 * Check current permission status
	 */
	async checkPermission(): Promise<PermissionStatus> {
		if (!this.isAvailable()) {
			return 'unavailable';
		}

		try {
			const result = await Contacts.checkPermissions();
			console.log('[DeviceContacts] checkPermissions result:', result);
			this.permissionStatus = normalizePermissionStatus(result.contacts);
			return this.permissionStatus;
		} catch (error) {
			console.error('[DeviceContacts] Permission check failed:', error);
			return 'unavailable';
		}
	}

	/**
	 * Request contacts permission
	 */
	async requestPermission(): Promise<PermissionStatus> {
		if (!this.isAvailable()) {
			return 'unavailable';
		}

		try {
			const result = await Contacts.requestPermissions();
			console.log('[DeviceContacts] requestPermissions result:', result);
			this.permissionStatus = normalizePermissionStatus(result.contacts);
			return this.permissionStatus;
		} catch (error) {
			console.error('[DeviceContacts] Permission request failed:', error);
			return 'denied';
		}
	}

	/**
	 * Fetch all device contacts with name and photo
	 * Results are cached until clearCache() is called
	 */
	async getContacts(): Promise<DeviceContact[]> {
		if (!this.isAvailable()) {
			return [];
		}

		// Return cached contacts if available
		if (this.cachedContacts !== null) {
			return this.cachedContacts;
		}

		// Check permission first
		const permission = await this.checkPermission();
		if (permission !== 'granted') {
			return [];
		}

		try {
			const result = await Contacts.getContacts({
				projection: {
					name: true,
					phones: true,
					emails: true,
					image: true
				}
			});

			this.cachedContacts = result.contacts
				.filter((c) => c.name?.display) // Only contacts with names
				.map((c) => {
					// Normalize photo to always be a complete data URL or undefined
					let photoThumbnail: string | undefined;
					if (c.image?.base64String) {
						const base64 = c.image.base64String;
						// Check if it already has the data URL prefix (Android does this)
						if (base64.startsWith('data:')) {
							photoThumbnail = base64;
						} else {
							photoThumbnail = `data:image/jpeg;base64,${base64}`;
						}
					}

					return {
						contactId: c.contactId,
						displayName: c.name?.display ?? '',
						photoThumbnail,
						phoneNumbers: c.phones?.map((p) => ({
							number: p.number ?? '',
							label: p.type
						})),
						emails: c.emails?.map((e) => ({
							address: e.address ?? '',
							label: e.type
						}))
					};
				})
				.sort((a, b) => a.displayName.localeCompare(b.displayName));

			return this.cachedContacts;
		} catch (error) {
			console.error('[DeviceContacts] Failed to fetch contacts:', error);
			return [];
		}
	}

	/**
	 * Search device contacts by name
	 */
	async searchContacts(query: string, limit: number = 20): Promise<DeviceContact[]> {
		const contacts = await this.getContacts();

		if (!query.trim()) {
			return contacts.slice(0, limit);
		}

		const lowerQuery = query.toLowerCase();
		return contacts.filter((c) => c.displayName.toLowerCase().includes(lowerQuery)).slice(0, limit);
	}

	/**
	 * Get a single contact by ID
	 */
	async getContactById(contactId: string): Promise<DeviceContact | null> {
		const contacts = await this.getContacts();
		return contacts.find((c) => c.contactId === contactId) ?? null;
	}

	/**
	 * Clear the contacts cache (call when modal opens to get fresh data)
	 */
	clearCache(): void {
		this.cachedContacts = null;
	}

	/**
	 * Open a contact in the native Contacts app
	 */
	async openContact(contactId: string): Promise<boolean> {
		if (!this.isAvailable()) {
			console.warn('[DeviceContacts] Cannot open contact - not on native platform');
			return false;
		}

		try {
			console.log('[DeviceContacts] Opening contact:', contactId);
			await ContactOpener.openContact({ contactId });
			return true;
		} catch (error) {
			console.error('[DeviceContacts] Failed to open contact:', error);
			return false;
		}
	}
}

// Export singleton instance
export const deviceContacts = new DeviceContactsService();
