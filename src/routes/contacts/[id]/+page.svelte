<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { contactsStore } from '$lib/stores/contacts.svelte';
	import { tagsStore } from '$lib/stores/tags.svelte';
	import { sampleContacts } from '$lib/data/sampleContacts';
	import { TAG_COLORS, type Tag, type TagColor } from '$lib/types/contact';
	import TagChip from '$lib/components/TagChip.svelte';
	import { daysUntilDue, formatLastContacted, getUrgencyLevel } from '$lib/utils/urgency';
	import { deviceContacts, ContactOpener } from '$lib/services/deviceContacts';
	import { Capacitor } from '@capacitor/core';
	import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
	import type { Contact, ContactMethod, Cadence, Kid, Partner, RelationshipFields } from '$lib/types/contact';
	import RelationshipFieldsComponent from '$lib/components/RelationshipFields.svelte';
	import KidChip from '$lib/components/KidChip.svelte';
	import PartnerChip from '$lib/components/PartnerChip.svelte';
	import BottomSheetModal from '$lib/components/BottomSheetModal.svelte';
	import { Calendar } from '$lib/components/ui/calendar';
	import { today, getLocalTimeZone, type DateValue, CalendarDate } from '@internationalized/date';

	let contact = $state<Contact | null>(null);
	let deviceContactInfo = $state<{ phone?: string; email?: string } | null>(null);
	let selectedMethod = $state<ContactMethod | undefined>(undefined);
	let logNote = $state('');
	let logDate = $state('');
	let logIsContact = $state(true);
	let showCadencePicker = $state(false);
	let showSnoozePicker = $state(false);
	let calendarOpen = $state(false);
	let selectedCalendarDate = $state<DateValue | undefined>(undefined);
	let showAddDetailPicker = $state(false);
	let showRemoveConfirm = $state(false);
	let showDeleteConfirm = $state(false);
	let showPromoteToActive = $state(false);
	let promoteSelectedCadence = $state<Cadence>('monthly');
	let showPhotoPicker = $state(false);
	let showEditProfile = $state(false);
	let editName = $state('');
	let showAddHistory = $state(false);
	let historyDate = $state('');
	let historyNote = $state('');
	let editingHistoryIndex = $state<number | null>(null);
	let showTagPicker = $state(false);
	let newTagName = $state('');
	let newTagColor = $state<TagColor>('blue');
	let editingTagId = $state<string | null>(null);
	let editTagName = $state('');
	let editTagColor = $state<TagColor>('blue');

	// Inline editing states
	let editingField = $state<string | null>(null);
	let editValue = $state('');

	
	const contactMethods: { method: ContactMethod; icon: string; label: string }[] = [
		{ method: 'call', icon: '📞', label: 'Call' },
		{ method: 'text', icon: '💬', label: 'Text' },
		{ method: 'email', icon: '✉️', label: 'Email' },
		{ method: 'in-person', icon: '👤', label: 'In person' },
		{ method: 'video', icon: '📹', label: 'Video' }
	];

	const cadenceOptions: { value: Cadence; label: string }[] = [
		{ value: 'weekly', label: 'Weekly' },
		{ value: 'monthly', label: 'Monthly' },
		{ value: 'quarterly', label: 'Quarterly' },
		{ value: 'yearly', label: 'Yearly' }
	];

	const snoozeOptions = [
		{ days: 3, label: '3 days' },
		{ days: 7, label: '1 week' }
	];

	const aboutFields = [
		{ field: 'pets', label: 'Pets' },
		{ field: 'work', label: 'Work' },
		{ field: 'location', label: 'Location' },
		{ field: 'howWeMet', label: 'Met' },
		{ field: 'preferredMethod', label: 'Prefers' }
	] as const;

	// State for adding new kids
	let showAddKidModal = $state(false);
	type AgeMode = 'age' | 'year' | 'birthday';
	let newKidName = $state('');
	let newKidAgeMode = $state<AgeMode>('age');
	let newKidAgeValue = $state('');
	let newKidNotes = $state('');

	function handleKidUpdate(index: number, updatedKid: Kid) {
		if (!contact) return;
		const newKids = [...(contact.kids ?? [])];
		newKids[index] = { ...newKids[index], ...updatedKid };
		contactsStore.update(contact.id, { kids: newKids });
	}

	function handleKidRemove(index: number) {
		if (!contact) return;
		const newKids = (contact.kids ?? []).filter((_, i) => i !== index);
		contactsStore.update(contact.id, { kids: newKids.length > 0 ? newKids : undefined });
	}

	function handlePartnerUpdate(partner: Partner) {
		if (!contact) return;
		contactsStore.update(contact.id, { partner });
	}

	function handlePartnerRemove() {
		if (!contact) return;
		contactsStore.update(contact.id, { partner: undefined });
	}

	// State for adding new partner
	let showAddPartnerModal = $state(false);
	let newPartnerName = $state('');
	let newPartnerData = $state<Partial<RelationshipFields>>({});

	function openAddPartnerModal() {
		newPartnerName = '';
		newPartnerData = {};
		showAddPartnerModal = true;
	}

	function closeAddPartnerModal() {
		showAddPartnerModal = false;
	}

	function saveNewPartner() {
		if (!contact || !newPartnerName.trim()) return;
		const partner: Partner = {
			name: newPartnerName.trim(),
			...newPartnerData
		};
		contactsStore.update(contact.id, { partner });
		showAddPartnerModal = false;
	}

	function openAddKidModal() {
		newKidName = '';
		newKidAgeMode = 'age';
		newKidAgeValue = '';
		newKidNotes = '';
		showAddKidModal = true;
	}

	function closeAddKidModal() {
		showAddKidModal = false;
	}

	function saveNewKid() {
		if (!contact || !newKidName.trim()) return;

		const newKid: Kid = {
			name: newKidName.trim(),
			notes: newKidNotes.trim() || undefined
		};

		const trimmedValue = newKidAgeValue.trim();
		if (newKidAgeMode === 'birthday' && trimmedValue) {
			newKid.birthDate = trimmedValue;
		} else if (newKidAgeMode === 'year' && trimmedValue) {
			const year = parseInt(trimmedValue, 10);
			if (!isNaN(year) && year >= 1900 && year <= new Date().getFullYear()) {
				newKid.birthYear = year;
			}
		} else if (newKidAgeMode === 'age' && trimmedValue) {
			const age = parseInt(trimmedValue, 10);
			if (!isNaN(age) && age >= 0) {
				newKid.ageAsOf = {
					age,
					asOfDate: new Date().toISOString().split('T')[0]
				};
			}
		}

		const newKids = [...(contact.kids ?? []), newKid];
		contactsStore.update(contact.id, { kids: newKids });
		showAddKidModal = false;
	}

	function getFieldValue(field: string): string | string[] | undefined {
		if (!contact) return undefined;
		if (field === 'preferredMethod') {
			return contact.preferredMethod ? getMethodLabel(contact.preferredMethod) : undefined;
		}
		return (contact as any)[field];
	}

	function getFilledFields() {
		return aboutFields.filter((f) => {
			const val = getFieldValue(f.field);
			return val !== undefined && val !== null && (Array.isArray(val) ? val.length > 0 : val !== '');
		});
	}

	function getEmptyFields() {
		return aboutFields.filter((f) => {
			const val = getFieldValue(f.field);
			return val === undefined || val === null || (Array.isArray(val) ? val.length === 0 : val === '');
		});
	}

	function addDetail(field: string) {
		showAddDetailPicker = false;
		startEditing(field, undefined);
	}

	onMount(() => {
		contactsStore.init();
		tagsStore.init();
		if (contactsStore.all.length === 0) {
			contactsStore.loadSampleData(sampleContacts);
		}
		loadContact();
	});

	function loadContact() {
		const id = $page.params.id;
		if (id) {
			contact = contactsStore.getById(id) ?? null;
		}
	}

	// Keep contact in sync with store updates
	// Must read from contactsStore.all to establish reactive tracking
	$effect(() => {
		const id = $page.params.id;
		const _ = contactsStore.all; // establish reactive dependency on the store
		if (id) {
			contact = contactsStore.getById(id) ?? null;
		}
	});

	// Fetch device contact info for quick actions
	$effect(() => {
		if (contact?.deviceContactId) {
			deviceContacts.getContactById(contact.deviceContactId).then((dc) => {
				if (dc) {
					deviceContactInfo = {
						phone: dc.phoneNumbers?.[0]?.number,
						email: dc.emails?.[0]?.address
					};
				}
			});
		} else {
			deviceContactInfo = null;
		}
	});

	function openReachOutModal() {
		openAddHistory(true);
	}

	function handleSnooze(days: number) {
		if (!contact) return;
		contactsStore.snooze(contact.id, days);
		showSnoozePicker = false;
		goto('/');
	}

	function openDatePicker() {
		// Set initial date to current snooze date or tomorrow
		if (contact?.snoozedUntil && contact.snoozedUntil > new Date()) {
			const d = contact.snoozedUntil;
			selectedCalendarDate = new CalendarDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
		} else {
			selectedCalendarDate = today(getLocalTimeZone()).add({ days: 1 });
		}
		calendarOpen = true;
	}

	function closeCalendar() {
		calendarOpen = false;
	}

	function handleCalendarSelect(date: DateValue | undefined) {
		if (!contact || !date) return;
		const jsDate = new Date(date.year, date.month - 1, date.day, 12, 0, 0);
		contactsStore.update(contact.id, { snoozedUntil: jsDate });
		calendarOpen = false;
		showSnoozePicker = false;
		goto('/');
	}

	// Minimum date for calendar (tomorrow)
	const minDate = $derived(today(getLocalTimeZone()).add({ days: 1 }));

	function handleCadenceChange(cadence: Cadence) {
		if (!contact) return;
		contactsStore.update(contact.id, { cadence });
		showCadencePicker = false;
	}

	function handleMoveToSomeday() {
		if (!contact) return;
		contactsStore.changeState(contact.id, 'someday');
		goto('/');
	}

	function handlePromoteToActive() {
		if (!contact) return;
		contactsStore.changeState(contact.id, 'active', promoteSelectedCadence);
		showPromoteToActive = false;
	}

	function handleRemove() {
		if (!contact) return;
		contactsStore.changeState(contact.id, 'pool');
		goto('/');
	}

	function handlePermanentDelete() {
		if (!contact) return;
		contactsStore.delete(contact.id);
		goto('/people?tab=pool');
	}

	function startEditing(field: string, currentValue: string | string[] | undefined) {
		editingField = field;
		showAddDetailPicker = false;

		if (Array.isArray(currentValue)) {
			editValue = (currentValue as string[]).join(', ');
		} else {
			editValue = (currentValue as string) ?? '';
		}
	}

	function saveEdit() {
		if (!contact || !editingField) return;

		let updates: Partial<Contact> = {};

		if (editingField === 'pets') {
			const arr = editValue
				.split(',')
				.map((s) => s.trim())
				.filter(Boolean);
			updates = { pets: arr.length > 0 ? arr : undefined };
		} else if (editingField === 'preferredMethod') {
			const method = editValue as ContactMethod;
			updates = { preferredMethod: contactMethods.some((m) => m.method === method) ? method : undefined };
		} else {
			updates = { [editingField]: editValue || undefined };
		}

		contactsStore.update(contact.id, updates);
		editingField = null;
		editValue = '';
	}

	function cancelEdit() {
		editingField = null;
		editValue = '';
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && !e.shiftKey) {
			e.preventDefault();
			saveEdit();
		} else if (e.key === 'Escape') {
			cancelEdit();
		}
	}

	function getLastContactedText(c: Contact): string {
		return `Last reached out ${formatLastContacted(c.lastContacted)}`;
	}

	function getNudgeInfo(c: Contact): { text: string; color: string } | null {
		const level = getUrgencyLevel(c);
		if (level === 'due-soon') {
			return { text: 'Time to connect', color: 'bg-amber-100 text-amber-700' };
		}
		if (level === 'overdue') {
			return { text: 'Reconnect', color: 'bg-orange-100 text-orange-700' };
		}
		return null;
	}

	function isSnoozed(c: Contact): boolean {
		if (!c.snoozedUntil) return false;
		return c.snoozedUntil > new Date();
	}

	function formatSnoozeDate(date: Date): string {
		const now = new Date();
		const diff = date.getTime() - now.getTime();
		const days = Math.ceil(diff / (24 * 60 * 60 * 1000));

		if (days === 0) return 'today';
		if (days === 1) return 'tomorrow';
		if (days < 7) return `in ${days} days`;
		return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
	}

	function clearSnooze() {
		if (!contact) return;
		contactsStore.update(contact.id, { snoozedUntil: undefined });
		showSnoozePicker = false;
	}

	function formatDateParts(date: Date): { monthDay: string; year: string } {
		return {
			monthDay: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
			year: date.getFullYear().toString()
		};
	}

	function getMethodLabel(method?: ContactMethod): string {
		if (!method) return '';
		const found = contactMethods.find((m) => m.method === method);
		return found ? found.label : method;
	}

	function renderNote(text: string): string {
		// Escape HTML to prevent XSS
		const escaped = text
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;');

		// Process line by line
		const lines = escaped.split('\n');
		let inList = false;
		let result: string[] = [];

		for (const line of lines) {
			const bulletMatch = line.match(/^(\s*)[-*]\s+(.+)$/);
			if (bulletMatch) {
				if (!inList) {
					result.push('<ul class="list-disc list-inside space-y-0.5">');
					inList = true;
				}
				result.push(`<li>${bulletMatch[2]}</li>`);
			} else {
				if (inList) {
					result.push('</ul>');
					inList = false;
				}
				if (line.trim()) {
					result.push(`<p>${line}</p>`);
				} else {
					result.push('<br/>');
				}
			}
		}
		if (inList) {
			result.push('</ul>');
		}

		return result.join('');
	}

	async function openInContacts() {
		if (!contact?.deviceContactId) return;
		await deviceContacts.openContact(contact.deviceContactId);
	}

	async function openExternalUrl(url: string) {
		if (Capacitor.isNativePlatform()) {
			// Use our native plugin for proper back navigation on Android
			await ContactOpener.openUrl({ url });
		} else {
			window.location.href = url;
		}
	}

	function handleCall() {
		if (!deviceContactInfo?.phone) return;
		// tel: opens the dialer with number ready (doesn't immediately call)
		openExternalUrl(`tel:${deviceContactInfo.phone}`);
	}

	function handleText() {
		if (!deviceContactInfo?.phone) return;
		openExternalUrl(`sms:${deviceContactInfo.phone}`);
	}

	function handleEmail() {
		if (!deviceContactInfo?.email) return;
		openExternalUrl(`mailto:${deviceContactInfo.email}`);
	}

	async function handlePhotoFromCamera() {
		showPhotoPicker = false;
		try {
			const photo = await Camera.getPhoto({
				quality: 90,
				allowEditing: true,
				resultType: CameraResultType.DataUrl,
				source: CameraSource.Camera,
				width: 400,
				height: 400
			});
			if (photo.dataUrl && contact) {
				contactsStore.update(contact.id, { photo: photo.dataUrl });
			}
		} catch (e) {
			// User cancelled or error - ignore
			console.log('Camera cancelled or error:', e);
		}
	}

	async function handlePhotoFromGallery() {
		showPhotoPicker = false;
		try {
			const photo = await Camera.getPhoto({
				quality: 90,
				allowEditing: true,
				resultType: CameraResultType.DataUrl,
				source: CameraSource.Photos,
				width: 400,
				height: 400
			});
			if (photo.dataUrl && contact) {
				contactsStore.update(contact.id, { photo: photo.dataUrl });
			}
		} catch (e) {
			// User cancelled or error - ignore
			console.log('Gallery cancelled or error:', e);
		}
	}

	function handleRemovePhoto() {
		if (!contact) return;
		contactsStore.update(contact.id, { photo: undefined });
		showPhotoPicker = false;
	}

	function openEditProfile() {
		if (!contact) return;
		editName = contact.name;
		showEditProfile = true;
	}

	function saveProfileName() {
		if (!contact || !editName.trim()) return;
		contactsStore.update(contact.id, { name: editName.trim() });
	}

	function closeEditProfile() {
		showEditProfile = false;
		editName = '';
	}

	function openAddHistory(asContact: boolean = false) {
		logDate = new Date().toISOString().split('T')[0]; // Default to today
		logNote = '';
		logIsContact = asContact;
		selectedMethod = asContact ? contact?.preferredMethod : undefined;
		historyDate = '';
		historyNote = '';
		editingHistoryIndex = null;
		showAddHistory = true;
	}

	function closeAddHistory() {
		showAddHistory = false;
		logDate = '';
		logNote = '';
		logIsContact = true;
		selectedMethod = undefined;
		historyDate = '';
		historyNote = '';
		editingHistoryIndex = null;
	}

	function saveHistoryEntry() {
		if (!contact) return;

		if (editingHistoryIndex !== null) {
			// Editing existing entry
			if (!historyDate || !historyNote.trim()) return;

			const updatedHistory = [...contact.contactHistory];
			updatedHistory[editingHistoryIndex] = {
				...updatedHistory[editingHistoryIndex],
				date: new Date(historyDate + 'T12:00:00'),
				note: historyNote.trim(),
				isContact: logIsContact,
				method: logIsContact ? selectedMethod : undefined
			};

			// Sort by date
			updatedHistory.sort((a, b) => a.date.getTime() - b.date.getTime());

			// Recalculate lastContacted from the most recent contact entry
			// Backwards compat: if isContact is undefined but has method, treat as contact
			const contacts = updatedHistory.filter((h) => h.isContact ?? (h.method !== undefined));
			const mostRecent = contacts.length > 0 ? contacts[contacts.length - 1].date : undefined;

			contactsStore.update(contact.id, {
				contactHistory: updatedHistory,
				lastContacted: mostRecent
			});
			closeAddHistory();
		} else {
			// Adding new entry - use the unified modal flow
			if (!logDate) return;

			const date = new Date(logDate + 'T12:00:00');
			contactsStore.logContact(contact.id, {
				isContact: logIsContact,
				method: logIsContact ? selectedMethod : undefined,
				note: logNote || undefined,
				date
			});
			closeAddHistory();
			if (logIsContact) {
				goto('/');
			}
		}
	}

	function editHistoryEntry(index: number) {
		if (!contact) return;
		const entry = contact.contactHistory[index];
		historyDate = entry.date.toISOString().split('T')[0];
		historyNote = entry.note ?? '';
		// Backwards compat: if isContact is undefined but has method, treat as contact
		logIsContact = entry.isContact ?? (entry.method !== undefined);
		selectedMethod = entry.method;
		editingHistoryIndex = index;
		showAddHistory = true;
	}

	function deleteHistoryEntry() {
		if (!contact || editingHistoryIndex === null) return;
		const updatedHistory = contact.contactHistory.filter((_, i) => i !== editingHistoryIndex);

		// Recalculate lastContacted from the most recent contact entry only
		// Backwards compat: if isContact is undefined but has method, treat as contact
		const contacts = updatedHistory.filter((h) => h.isContact ?? (h.method !== undefined));
		const mostRecent = contacts.length > 0 ? contacts[contacts.length - 1].date : undefined;

		contactsStore.update(contact.id, {
			contactHistory: updatedHistory,
			lastContacted: mostRecent
		});
		closeAddHistory();
	}

	// Tag management
	const contactTags = $derived(contact ? tagsStore.getByIds(contact.tags ?? []) : []);
	const availableColors: TagColor[] = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink', 'gray'];

	function toggleTag(tagId: string) {
		if (!contact) return;
		const currentTags = contact.tags ?? [];
		const newTags = currentTags.includes(tagId)
			? currentTags.filter((id) => id !== tagId)
			: [...currentTags, tagId];
		contactsStore.update(contact.id, { tags: newTags });
	}

	function createAndAddTag() {
		if (!contact || !newTagName.trim()) return;
		const tag = tagsStore.create(newTagName.trim(), newTagColor);
		const currentTags = contact.tags ?? [];
		contactsStore.update(contact.id, { tags: [...currentTags, tag.id] });
		newTagName = '';
		newTagColor = 'blue';
	}

	function closeTagPicker() {
		showTagPicker = false;
		newTagName = '';
		newTagColor = 'blue';
		editingTagId = null;
		editTagName = '';
		editTagColor = 'blue';
	}

	function startEditingTag(tag: Tag) {
		editingTagId = tag.id;
		editTagName = tag.name;
		editTagColor = tag.color;
	}

	function saveTagEdit() {
		if (!editingTagId || !editTagName.trim()) return;
		tagsStore.update(editingTagId, { name: editTagName.trim(), color: editTagColor });
		editingTagId = null;
		editTagName = '';
		editTagColor = 'blue';
	}

	function cancelTagEdit() {
		editingTagId = null;
		editTagName = '';
		editTagColor = 'blue';
	}

	function deleteTag(tagId: string) {
		// Remove from all contacts first
		if (contact?.tags?.includes(tagId)) {
			contactsStore.update(contact.id, { tags: contact.tags.filter(id => id !== tagId) });
		}
		tagsStore.delete(tagId);
		editingTagId = null;
	}
</script>

{#if contact}
	<div class="flex h-dvh flex-col bg-stone-100 sm:h-auto sm:min-h-screen">
		<!-- Phone frame for desktop preview -->
		<div
			class="relative flex h-full w-full flex-col overflow-hidden bg-white sm:mx-auto sm:my-4 sm:h-auto sm:max-h-[800px] sm:max-w-sm sm:rounded-3xl sm:shadow-2xl"
		>
			<!-- Header -->
			<div class="relative bg-gradient-to-b from-amber-50 to-white px-4 pb-2 pt-2" style="padding-top: calc(env(safe-area-inset-top, 0px) + 0.25rem);">
				<button
					type="button"
					onclick={() => history.back()}
					class="absolute left-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-stone-600 shadow-sm"
					style="top: calc(env(safe-area-inset-top, 0px) + 0.25rem);"
					aria-label="Go back"
				>
					<svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
					</svg>
				</button>

				<div class="flex flex-col items-center pt-2">
					<!-- Photo -->
					<div class="h-24 w-24 overflow-hidden rounded-full border-4 border-white shadow-lg">
						{#if contact.photo}
							<img src={contact.photo} alt={contact.name} class="h-full w-full object-cover" />
						{:else}
							<div class="flex h-full w-full items-center justify-center bg-stone-200 text-4xl text-stone-500">
								{contact.name.charAt(0).toUpperCase()}
							</div>
						{/if}
					</div>

					<!-- Name + Edit link -->
					<h1 class="mt-2 text-xl font-semibold text-stone-800">{contact.name}</h1>
					<button
						type="button"
						onclick={openEditProfile}
						class="mt-0.5 flex items-center gap-1 text-xs text-stone-400 hover:text-stone-600"
					>
						<svg class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
						</svg>
						<span>Edit</span>
					</button>

					<!-- Cadence (tappable) and device contact link -->
					<div class="mt-1 flex items-center gap-2">
						<div class="relative">
							<button
								type="button"
								onclick={() => (showCadencePicker = !showCadencePicker)}
								class="flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1 text-sm text-stone-600 hover:bg-stone-200"
							>
								<span class="capitalize">{contact.cadence ?? 'No cadence'}</span>
								<svg class="h-3.5 w-3.5 text-stone-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
								</svg>
							</button>

						<!-- Cadence picker dropdown -->
						{#if showCadencePicker}
							<button
								type="button"
								class="fixed inset-0 z-10 cursor-default"
								onclick={() => (showCadencePicker = false)}
								aria-label="Close dropdown"
							></button>
							<div class="absolute left-1/2 top-full z-20 mt-1 -translate-x-1/2 rounded-lg bg-white p-2 shadow-lg ring-1 ring-stone-200">
								{#each cadenceOptions as option}
									<button
										type="button"
										onclick={() => handleCadenceChange(option.value)}
										class="block w-full rounded px-4 py-2 text-left text-sm hover:bg-stone-100 {contact.cadence === option.value ? 'bg-amber-50 text-amber-700' : 'text-stone-700'}"
									>
										{option.label}
									</button>
								{/each}
							</div>
						{/if}
						</div>

						{#if contact.deviceContactId}
							<button
								type="button"
								onclick={openInContacts}
								class="flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-600 hover:bg-blue-100"
								title="Open in Contacts app"
							>
								<svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
								</svg>
								<span>Contacts</span>
							</button>
						{/if}
					</div>

					<!-- Last contacted + nudge badge -->
					<div class="mt-1 flex items-center justify-center gap-2">
						<p class="text-sm text-stone-500">{getLastContactedText(contact)}</p>
						{#if getNudgeInfo(contact)}
							{@const nudge = getNudgeInfo(contact)}
							<span class="rounded-full px-2 py-0.5 text-xs font-medium {nudge?.color}">
								{nudge?.text}
							</span>
						{/if}
					</div>

					<!-- Quick action buttons -->
					{#if deviceContactInfo?.phone || deviceContactInfo?.email}
						<div class="mt-3 flex items-center justify-center gap-4">
							{#if deviceContactInfo.phone}
								<button
									type="button"
									onclick={handleCall}
									class="flex h-12 w-12 items-center justify-center rounded-full bg-stone-100 text-amber-500 transition-colors hover:bg-stone-200 hover:text-amber-600 active:bg-stone-300"
									title="Call"
								>
									<svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
									</svg>
								</button>
								<button
									type="button"
									onclick={handleText}
									class="flex h-12 w-12 items-center justify-center rounded-full bg-stone-100 text-amber-500 transition-colors hover:bg-stone-200 hover:text-amber-600 active:bg-stone-300"
									title="Text"
								>
									<svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
									</svg>
								</button>
							{/if}
							{#if deviceContactInfo.email}
								<button
									type="button"
									onclick={handleEmail}
									class="flex h-12 w-12 items-center justify-center rounded-full bg-stone-100 text-amber-500 transition-colors hover:bg-stone-200 hover:text-amber-600 active:bg-stone-300"
									title="Email"
								>
									<svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
									</svg>
								</button>
							{/if}
						</div>
					{/if}
				</div>
			</div>

			<!-- Action area - fixed below header -->
			<div class="border-b border-stone-100 bg-white px-4 py-3">
				<!-- I reached out button -->
				<button
					type="button"
					onclick={openReachOutModal}
					class="w-full rounded-xl bg-amber-500 py-3 text-center font-medium text-white shadow-sm hover:bg-amber-600 active:bg-amber-700"
				>
					I reached out
				</button>

				<!-- Remind me later -->
				{#if isSnoozed(contact)}
					<!-- Show current reminder -->
					<div class="mt-3 rounded-lg bg-amber-50 px-3 py-2">
						<div class="flex items-center justify-between">
							<div class="flex items-center gap-2 text-sm text-amber-700">
								<span>🔔</span>
								<span>Reminder {formatSnoozeDate(contact.snoozedUntil!)}</span>
							</div>
							<div class="flex gap-1">
								<button
									type="button"
									onclick={openDatePicker}
									class="rounded px-2 py-1 text-xs text-amber-600 hover:bg-amber-100"
								>
									Change
								</button>
								<button
									type="button"
									onclick={clearSnooze}
									class="rounded px-2 py-1 text-xs text-stone-500 hover:bg-stone-100"
								>
									Clear
								</button>
							</div>
						</div>
					</div>
				{:else}
					<!-- No reminder set -->
					<button
						type="button"
						onclick={() => (showSnoozePicker = !showSnoozePicker)}
						class="mt-3 flex w-full items-center justify-center gap-2 rounded-lg py-2 text-sm text-stone-500 hover:bg-stone-50"
					>
						<span>🔔</span>
						<span>Remind me in...</span>
					</button>

					{#if showSnoozePicker}
						<div class="mt-2 flex flex-wrap justify-center gap-2">
							{#each snoozeOptions as option}
								<button
									type="button"
									onclick={() => handleSnooze(option.days)}
									class="rounded-full bg-stone-100 px-4 py-1.5 text-sm text-stone-600 hover:bg-stone-200"
								>
									{option.label}
								</button>
							{/each}
							<button
								type="button"
								onclick={openDatePicker}
								class="rounded-full bg-stone-100 px-4 py-1.5 text-sm text-stone-600 hover:bg-stone-200"
							>
								Pick date
							</button>
						</div>
					{/if}
				{/if}
			</div>

			<!-- Scrollable content -->
			<div class="flex-1 overflow-y-auto">
				<!-- Tags section -->
				<div class="border-b border-stone-100 px-4 py-3">
					<div class="flex flex-wrap items-center gap-2">
						{#each contactTags as tag}
							<TagChip {tag} onclick={() => (showTagPicker = true)} />
						{/each}
						<button
							type="button"
							onclick={() => (showTagPicker = true)}
							class="inline-flex items-center gap-1 rounded-full border border-dashed border-stone-300 px-2 py-0.5 text-sm text-stone-400 hover:border-stone-400 hover:text-stone-500"
						>
							<svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
							</svg>
							<span>Add tag</span>
						</button>
					</div>
				</div>

				<!-- Notes section -->
				<div class="border-b border-stone-100 px-4 py-4">
					<h2 class="mb-3 text-xs font-semibold uppercase tracking-wide text-stone-400">Notes</h2>

					{#if editingField === 'notes'}
						<textarea
							bind:value={editValue}
							onkeydown={handleKeydown}
							onblur={saveEdit}
							rows="3"
							class="w-full rounded-lg border border-amber-400 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-amber-400"
							autofocus
						></textarea>
					{:else}
						<button
							type="button"
							onclick={() => startEditing('notes', contact?.notes)}
							class="w-full rounded-lg bg-stone-50 px-3 py-3 text-left hover:bg-stone-100"
						>
							{#if contact.notes}
								<p class="text-sm text-stone-700 whitespace-pre-wrap">{contact.notes}</p>
							{:else}
								<p class="text-sm text-stone-300">Add notes about this person...</p>
							{/if}
						</button>
					{/if}
				</div>

				<!-- Partner section - only show if has partner -->
				{#if contact.partner}
					<div class="border-b border-stone-100 px-4 py-4">
						<div class="flex items-start gap-2">
							<span class="w-20 flex-shrink-0 pt-1 text-sm text-stone-400">Partner</span>
							<div class="flex flex-1 flex-wrap items-center gap-2">
								<PartnerChip
									partner={contact.partner}
									onUpdate={handlePartnerUpdate}
									onRemove={handlePartnerRemove}
								/>
							</div>
						</div>
					</div>
				{/if}

				<!-- Kids section - only show if has kids -->
				{#if contact.kids && contact.kids.length > 0}
					<div class="border-b border-stone-100 px-4 py-4">
						<div class="flex items-start gap-2">
							<span class="w-20 flex-shrink-0 pt-1 text-sm text-stone-400">Kids</span>
							<div class="flex flex-1 flex-wrap items-center gap-2">
								{#each contact.kids as kid, index}
									<KidChip
										{kid}
										onUpdate={(updatedKid) => handleKidUpdate(index, updatedKid)}
										onRemove={() => handleKidRemove(index)}
									/>
								{/each}

								<!-- Add another kid button -->
								<button
									type="button"
									onclick={openAddKidModal}
									class="inline-flex items-center gap-1 rounded-full border border-dashed border-stone-300 px-2.5 py-1 text-sm text-stone-400 transition-colors hover:border-stone-400 hover:text-stone-500"
								>
									<svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
									</svg>
									<span>Add</span>
								</button>
							</div>
						</div>
					</div>
				{/if}

				<!-- About section -->
				<div class="border-b border-stone-100 px-4 py-4">
					<div class="space-y-2">
						<!-- Show filled fields -->
						{#each getFilledFields() as item}
							{#if editingField === item.field}
								<div class="flex items-center gap-2">
									<span class="w-20 text-sm text-stone-400">{item.label}</span>
									<input
										type="text"
										bind:value={editValue}
										onkeydown={handleKeydown}
										onblur={saveEdit}
										class="flex-1 rounded border border-amber-400 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-amber-400"
										autofocus
									/>
								</div>
							{:else}
								{@const value = getFieldValue(item.field)}
								<button
									type="button"
									onclick={() => startEditing(item.field, item.field === 'preferredMethod' ? contact?.preferredMethod : (contact as any)?.[item.field])}
									class="flex w-full items-center gap-2 rounded px-1 py-1 text-left hover:bg-stone-50"
								>
									<span class="w-20 text-sm text-stone-400">{item.label}</span>
									<span class="flex-1 text-sm text-stone-700">
										{Array.isArray(value) ? value.join(', ') : value}
									</span>
								</button>
							{/if}
						{/each}

						<!-- Show field being added (if it's an empty field) -->
						{#if editingField && getEmptyFields().some((f) => f.field === editingField)}
							{@const item = aboutFields.find((f) => f.field === editingField)}
							{#if item}
								<div class="flex items-center gap-2">
									<span class="w-20 text-sm text-stone-400">{item.label}</span>
									<input
										type="text"
										bind:value={editValue}
										onkeydown={handleKeydown}
										onblur={saveEdit}
										class="flex-1 rounded border border-amber-400 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-amber-400"
										autofocus
									/>
								</div>
							{/if}
						{/if}

						<!-- Add detail button -->
						{#if (getEmptyFields().length > 0 || !contact.partner || !contact.kids?.length) && !editingField}
							<div class="relative pt-1">
								<button
									type="button"
									onclick={() => (showAddDetailPicker = !showAddDetailPicker)}
									class="flex items-center gap-1 text-sm text-stone-400 hover:text-stone-600"
								>
									<svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
									</svg>
									<span>Add detail</span>
								</button>

								{#if showAddDetailPicker}
									<button
										type="button"
										class="fixed inset-0 z-10 cursor-default"
										onclick={() => (showAddDetailPicker = false)}
										aria-label="Close dropdown"
									></button>
									<div class="absolute left-0 top-8 z-20 rounded-lg bg-white py-1 shadow-lg ring-1 ring-stone-200">
										{#if !contact.partner}
											<button
												type="button"
												onclick={() => { showAddDetailPicker = false; openAddPartnerModal(); }}
												class="block w-full px-4 py-2 text-left text-sm text-stone-700 hover:bg-stone-100"
											>
												Partner
											</button>
										{/if}
										{#if !contact.kids?.length}
											<button
												type="button"
												onclick={() => { showAddDetailPicker = false; openAddKidModal(); }}
												class="block w-full px-4 py-2 text-left text-sm text-stone-700 hover:bg-stone-100"
											>
												Kids
											</button>
										{/if}
										{#each getEmptyFields() as item}
											<button
												type="button"
												onclick={() => addDetail(item.field)}
												class="block w-full px-4 py-2 text-left text-sm text-stone-700 hover:bg-stone-100"
											>
												{item.label}
											</button>
										{/each}
									</div>
								{/if}
							</div>
						{/if}
					</div>
				</div>

				<!-- History section -->
				<div class="border-b border-stone-100 px-4 py-4">
					<h2 class="mb-3 text-xs font-semibold uppercase tracking-wide text-stone-400">History</h2>

					{#if contact.contactHistory.length > 0}
						<div class="space-y-4">
							{#each [...contact.contactHistory].reverse().slice(0, 10) as log, reversedIndex}
								{@const actualIndex = contact.contactHistory.length - 1 - reversedIndex}
								{@const isContactEntry = log.isContact ?? (log.method !== undefined)}
								<button
									type="button"
									onclick={() => editHistoryEntry(actualIndex)}
									class="flex w-full gap-3 rounded-lg p-1 -m-1 text-left hover:bg-stone-50 active:bg-stone-100"
								>
									<div class="flex-shrink-0 w-12 text-right">
										<div class="text-sm text-stone-400">{log.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
										<div class="text-sm text-stone-400">{log.date.getFullYear()}</div>
									</div>
									<div class="flex-1 min-w-0">
										<div class="flex items-center gap-2">
											{#if isContactEntry}
												<span class="inline-flex items-center rounded-full bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-700">
													{log.method ? getMethodLabel(log.method) : 'Connected'}
												</span>
											{/if}
										</div>
										{#if log.note}
											<div class="text-sm text-stone-600 {isContactEntry ? 'mt-1' : ''} [&_ul]:mt-1 [&_p]:leading-relaxed">
												{@html renderNote(log.note)}
											</div>
										{/if}
									</div>
								</button>
							{/each}
						</div>
					{:else}
						<p class="text-sm text-stone-400">No history yet</p>
					{/if}

					<!-- Add note button -->
					<button
						type="button"
						onclick={() => openAddHistory(false)}
						class="mt-3 flex items-center gap-1 text-sm text-stone-400 hover:text-stone-600"
					>
						<svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
						</svg>
						<span>Add note</span>
					</button>
				</div>

				<!-- Bottom actions -->
				<div class="px-4 py-4">
					{#if contact.state === 'active'}
						<button
							type="button"
							onclick={handleMoveToSomeday}
							class="flex w-full items-center gap-2 rounded-lg py-2 text-sm text-stone-500 hover:bg-stone-50"
						>
							<span>📦</span>
							<span>Move to Someday</span>
						</button>
						<button
							type="button"
							onclick={() => (showRemoveConfirm = true)}
							class="flex w-full items-center gap-2 rounded-lg py-2 text-sm text-stone-500 hover:bg-stone-50"
						>
							<span>📦</span>
							<span>Move to Pool</span>
						</button>
					{:else if contact.state === 'someday'}
						<button
							type="button"
							onclick={() => (showPromoteToActive = true)}
							class="flex w-full items-center gap-2 rounded-lg py-2 text-sm text-amber-600 hover:bg-amber-50"
						>
							<span>⭐</span>
							<span>Move to Active</span>
						</button>
						<button
							type="button"
							onclick={() => (showRemoveConfirm = true)}
							class="flex w-full items-center gap-2 rounded-lg py-2 text-sm text-stone-500 hover:bg-stone-50"
						>
							<span>📦</span>
							<span>Move to Pool</span>
						</button>
					{:else if contact.state === 'pool'}
						<button
							type="button"
							onclick={() => (showPromoteToActive = true)}
							class="flex w-full items-center gap-2 rounded-lg py-2 text-sm text-amber-600 hover:bg-amber-50"
						>
							<span>⭐</span>
							<span>Move to Active</span>
						</button>
						<button
							type="button"
							onclick={handleMoveToSomeday}
							class="flex w-full items-center gap-2 rounded-lg py-2 text-sm text-stone-500 hover:bg-stone-50"
						>
							<span>📦</span>
							<span>Move to Someday</span>
						</button>
						<button
							type="button"
							onclick={() => (showDeleteConfirm = true)}
							class="flex w-full items-center gap-2 rounded-lg py-2 text-sm text-red-500 hover:bg-red-50"
						>
							<span>🗑️</span>
							<span>Permanently delete</span>
						</button>
					{/if}
				</div>
			</div>

			<!-- Remove Confirmation Modal -->
			<BottomSheetModal open={showRemoveConfirm} onClose={() => (showRemoveConfirm = false)}>
				<h2 class="text-lg font-semibold text-stone-800">Move to Pool?</h2>
				<p class="mt-2 text-sm text-stone-500">
					{contact.name} will be moved back to the Pool. You can add them again later by searching.
				</p>

				<div class="mt-6 flex gap-3">
					<button
						type="button"
						onclick={() => (showRemoveConfirm = false)}
						class="flex-1 rounded-xl border border-stone-200 py-3 text-center font-medium text-stone-600 hover:bg-stone-50"
					>
						Cancel
					</button>
					<button
						type="button"
						onclick={handleRemove}
						class="flex-1 rounded-xl bg-stone-500 py-3 text-center font-medium text-white shadow-sm hover:bg-stone-600 active:bg-stone-700"
					>
						Move to Pool
					</button>
				</div>
			</BottomSheetModal>

			<!-- Permanent Delete Confirmation Modal -->
			<BottomSheetModal open={showDeleteConfirm} onClose={() => (showDeleteConfirm = false)}>
				<h2 class="text-lg font-semibold text-red-600">Permanently delete {contact.name}?</h2>
				<p class="mt-2 text-sm text-stone-500">
					This will permanently remove {contact.name} and all their notes, history, and data. This cannot be undone.
				</p>

				<div class="mt-6 flex gap-3">
					<button
						type="button"
						onclick={() => (showDeleteConfirm = false)}
						class="flex-1 rounded-xl border border-stone-200 py-3 text-center font-medium text-stone-600 hover:bg-stone-50"
					>
						Cancel
					</button>
					<button
						type="button"
						onclick={handlePermanentDelete}
						class="flex-1 rounded-xl bg-red-500 py-3 text-center font-medium text-white shadow-sm hover:bg-red-600 active:bg-red-700"
					>
						Delete Forever
					</button>
				</div>
			</BottomSheetModal>

			<!-- Calendar Modal -->
			<BottomSheetModal open={calendarOpen} onClose={closeCalendar}>
				<h2 class="text-lg font-semibold text-stone-800">Pick a date</h2>
				<div class="mt-4 flex justify-center">
					<Calendar
						type="single"
						bind:value={selectedCalendarDate}
						onValueChange={handleCalendarSelect}
						minValue={minDate}
						class="text-base [--cell-size:2.75rem]"
					/>
				</div>
				<button
					type="button"
					onclick={closeCalendar}
					class="mt-4 w-full rounded-xl border border-stone-200 py-3 text-center font-medium text-stone-600 hover:bg-stone-50"
				>
					Cancel
				</button>
			</BottomSheetModal>

			<!-- Add Kid Modal -->
			<BottomSheetModal open={showAddKidModal} onClose={closeAddKidModal}>
				<h2 class="text-lg font-semibold text-stone-800">Add Kid</h2>

				<!-- Name -->
				<div class="mt-4">
					<label class="block text-sm font-medium text-stone-600">
						Name
						<input
							type="text"
							bind:value={newKidName}
							class="mt-1 block w-full rounded-lg border border-stone-200 px-3 py-2 text-sm font-normal text-stone-800 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
							placeholder="Name"
						/>
					</label>
				</div>

				<!-- Age tracking -->
				<div class="mt-4">
					<span class="block text-sm font-medium text-stone-600">Age</span>
					<div class="mt-1 flex gap-2">
						<select
							value={newKidAgeMode}
							onchange={(e) => {
								newKidAgeMode = e.currentTarget.value as AgeMode;
								newKidAgeValue = '';
							}}
							aria-label="Age type"
							class="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
						>
							<option value="age">Age</option>
							<option value="year">Birth year</option>
							<option value="birthday">Birthday</option>
						</select>
						{#if newKidAgeMode === 'age'}
							<input
								type="number"
								value={newKidAgeValue}
								oninput={(e) => (newKidAgeValue = e.currentTarget.value)}
								placeholder="e.g. 7"
								min="0"
								max="120"
								class="flex-1 rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
							/>
						{:else if newKidAgeMode === 'year'}
							<input
								type="number"
								value={newKidAgeValue}
								oninput={(e) => (newKidAgeValue = e.currentTarget.value)}
								placeholder="e.g. 2017"
								min="1900"
								max={new Date().getFullYear()}
								class="flex-1 rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
							/>
						{:else}
							<input
								type="date"
								bind:value={newKidAgeValue}
								max={new Date().toISOString().split('T')[0]}
								class="flex-1 rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
							/>
						{/if}
					</div>
				</div>

				<!-- Notes -->
				<div class="mt-4">
					<label class="block text-sm font-medium text-stone-600">
						Notes
						<textarea
							bind:value={newKidNotes}
							class="mt-1 block w-full resize-none rounded-lg border border-stone-200 px-3 py-2 text-sm font-normal text-stone-800 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
							placeholder="Loves dinosaurs, allergic to peanuts..."
							rows="3"
						></textarea>
					</label>
				</div>

				<!-- Actions -->
				<div class="mt-6 flex gap-3">
					<button
						type="button"
						onclick={closeAddKidModal}
						class="flex-1 rounded-xl border border-stone-200 py-3 text-center font-medium text-stone-600 hover:bg-stone-50"
					>
						Cancel
					</button>
					<button
						type="button"
						onclick={saveNewKid}
						disabled={!newKidName.trim()}
						class="flex-1 rounded-xl bg-amber-500 py-3 text-center font-medium text-white shadow-sm hover:bg-amber-600 active:bg-amber-700 disabled:opacity-50"
					>
						Add
					</button>
				</div>
			</BottomSheetModal>

			<!-- Add Partner Modal -->
			<BottomSheetModal open={showAddPartnerModal} onClose={closeAddPartnerModal}>
				<h2 class="text-lg font-semibold text-stone-800">Add Partner</h2>

				<RelationshipFieldsComponent
					name={newPartnerName}
					data={newPartnerData}
					defaultFields={['notes', 'occupation']}
					onNameChange={(name) => (newPartnerName = name)}
					onDataChange={(data) => (newPartnerData = data)}
				/>

				<!-- Actions -->
				<div class="mt-6 flex gap-3">
					<button
						type="button"
						onclick={closeAddPartnerModal}
						class="flex-1 rounded-xl border border-stone-200 py-3 text-center font-medium text-stone-600 hover:bg-stone-50"
					>
						Cancel
					</button>
					<button
						type="button"
						onclick={saveNewPartner}
						disabled={!newPartnerName.trim()}
						class="flex-1 rounded-xl bg-amber-500 py-3 text-center font-medium text-white shadow-sm hover:bg-amber-600 active:bg-amber-700 disabled:opacity-50"
					>
						Add
					</button>
				</div>
			</BottomSheetModal>

			<!-- Promote to Active Modal -->
			<BottomSheetModal open={showPromoteToActive} onClose={() => (showPromoteToActive = false)}>
				<h2 class="text-lg font-semibold text-stone-800">Move to Active</h2>
				<p class="mt-2 text-sm text-stone-500">Set a reminder cadence for {contact.name}</p>

				<div class="mt-4 flex flex-wrap gap-2">
					{#each cadenceOptions as option (option.value)}
						<button
							type="button"
							class="rounded-full px-4 py-2 text-sm font-medium transition-colors {promoteSelectedCadence ===
							option.value
								? 'bg-amber-500 text-white'
								: 'bg-stone-100 text-stone-600 hover:bg-stone-200'}"
							onclick={() => (promoteSelectedCadence = option.value)}
						>
							{option.label}
						</button>
					{/each}
				</div>

				<div class="mt-6 flex gap-3">
					<button
						type="button"
						onclick={() => (showPromoteToActive = false)}
						class="flex-1 rounded-xl border border-stone-200 py-3 text-center font-medium text-stone-600 hover:bg-stone-50"
					>
						Cancel
					</button>
					<button
						type="button"
						onclick={handlePromoteToActive}
						class="flex-1 rounded-xl bg-amber-500 py-3 text-center font-medium text-white shadow-sm hover:bg-amber-600"
					>
						Move to Active
					</button>
				</div>
			</BottomSheetModal>

			<!-- Edit Profile Modal -->
			<BottomSheetModal open={showEditProfile} onClose={closeEditProfile}>
				<h2 class="text-lg font-semibold text-stone-800">Edit Profile</h2>

				<!-- Photo section -->
				<div class="mt-4 flex flex-col items-center">
					<button
						type="button"
						onclick={() => (showPhotoPicker = true)}
						class="group relative h-20 w-20 overflow-hidden rounded-full border-2 border-stone-200"
					>
						{#if contact.photo}
							<img src={contact.photo} alt={contact.name} class="h-full w-full object-cover" />
						{:else}
							<div class="flex h-full w-full items-center justify-center bg-stone-200 text-3xl text-stone-500">
								{contact.name.charAt(0).toUpperCase()}
							</div>
						{/if}
						<div class="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20 group-active:bg-black/30">
							<svg class="h-6 w-6 text-white opacity-0 group-hover:opacity-100" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
								<path stroke-linecap="round" stroke-linejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
							</svg>
						</div>
					</button>
					<button
						type="button"
						onclick={() => (showPhotoPicker = true)}
						class="mt-2 text-sm text-amber-600 hover:text-amber-700"
					>
						Change photo
					</button>
				</div>

				<!-- Name input -->
				<div class="mt-4">
					<label class="block text-sm font-medium text-stone-600">
						Name
						<input
							type="text"
							bind:value={editName}
							oninput={saveProfileName}
							class="mt-1 block w-full rounded-lg border border-stone-200 px-3 py-2 text-base font-normal text-stone-800 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
						/>
					</label>
				</div>

				<button
					type="button"
					onclick={closeEditProfile}
					class="mt-6 w-full rounded-xl bg-amber-500 py-3 text-center font-medium text-white shadow-sm hover:bg-amber-600"
				>
					Done
				</button>
			</BottomSheetModal>

			<!-- Photo Picker Modal -->
			<BottomSheetModal open={showPhotoPicker} onClose={() => (showPhotoPicker = false)}>
				<h2 class="text-lg font-semibold text-stone-800">Update Photo</h2>

				<div class="mt-4 space-y-2">
					<button
						type="button"
						onclick={handlePhotoFromCamera}
						class="flex w-full items-center gap-3 rounded-xl bg-stone-50 px-4 py-3 text-left hover:bg-stone-100"
					>
						<div class="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-600">
							<svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
								<path stroke-linecap="round" stroke-linejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
							</svg>
						</div>
						<div>
							<p class="font-medium text-stone-800">Take Photo</p>
							<p class="text-sm text-stone-500">Use camera to take a new photo</p>
						</div>
					</button>

					<button
						type="button"
						onclick={handlePhotoFromGallery}
						class="flex w-full items-center gap-3 rounded-xl bg-stone-50 px-4 py-3 text-left hover:bg-stone-100"
					>
						<div class="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-600">
							<svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
							</svg>
						</div>
						<div>
							<p class="font-medium text-stone-800">Choose from Gallery</p>
							<p class="text-sm text-stone-500">Pick an existing photo</p>
						</div>
					</button>

					{#if contact.photo}
						<button
							type="button"
							onclick={handleRemovePhoto}
							class="flex w-full items-center gap-3 rounded-xl bg-stone-50 px-4 py-3 text-left hover:bg-red-50"
						>
							<div class="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-red-600">
								<svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
								</svg>
							</div>
							<div>
								<p class="font-medium text-red-600">Remove Photo</p>
								<p class="text-sm text-stone-500">Go back to initials</p>
							</div>
						</button>
					{/if}
				</div>

				<button
					type="button"
					onclick={() => (showPhotoPicker = false)}
					class="mt-4 w-full rounded-xl border border-stone-200 py-3 text-center font-medium text-stone-600 hover:bg-stone-50"
				>
					Cancel
				</button>
			</BottomSheetModal>

			<!-- Unified Add/Edit History Modal -->
			<BottomSheetModal open={showAddHistory} onClose={closeAddHistory}>
				<h2 class="text-lg font-semibold text-stone-800">
					{editingHistoryIndex !== null ? 'Edit Entry' : 'Add to History'}
				</h2>

				<!-- Date input -->
				<div class="mt-4">
					<label class="block text-sm font-medium text-stone-600">
						When
						<input
							type="date"
							value={editingHistoryIndex !== null ? historyDate : logDate}
							oninput={(e) => {
								if (editingHistoryIndex !== null) {
									historyDate = e.currentTarget.value;
								} else {
									logDate = e.currentTarget.value;
								}
							}}
							max={new Date().toISOString().split('T')[0]}
							class="mt-1 block w-full rounded-lg border border-stone-200 px-3 py-2 text-base font-normal text-stone-800 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
						/>
					</label>
				</div>

				<!-- Note input -->
				<div class="mt-4">
					<label class="block text-sm font-medium text-stone-600">
						Note
						<textarea
							value={editingHistoryIndex !== null ? historyNote : logNote}
							oninput={(e) => {
								if (editingHistoryIndex !== null) {
									historyNote = e.currentTarget.value;
								} else {
									logNote = e.currentTarget.value;
								}
							}}
							rows="3"
							placeholder="What happened?"
							class="mt-1 block w-full resize-none rounded-lg border border-stone-200 px-3 py-2 text-base font-normal text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
						></textarea>
					</label>
				</div>

				<!-- We connected toggle -->
				<div class="mt-4">
					<button
						type="button"
						onclick={() => (logIsContact = !logIsContact)}
						class="flex w-full items-center justify-between rounded-lg border px-4 py-3 transition-colors {logIsContact
							? 'border-amber-300 bg-amber-50'
							: 'border-stone-200 bg-white'}"
					>
						<span class="text-sm font-medium {logIsContact ? 'text-amber-700' : 'text-stone-600'}">
							We connected
						</span>
						<div
							class="relative h-6 w-11 rounded-full transition-colors {logIsContact
								? 'bg-amber-500'
								: 'bg-stone-300'}"
						>
							<div
								class="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform {logIsContact
									? 'translate-x-5'
									: 'translate-x-0.5'}"
							></div>
						</div>
					</button>
					<p class="mt-1 text-xs text-stone-400">
						{logIsContact ? 'This will reset your reminder timer' : 'Just a note - won\'t affect reminders'}
					</p>
				</div>

				<!-- Method picker (only shown when "We connected" is on) -->
				{#if logIsContact}
					<div class="mt-4">
						<p class="text-sm font-medium text-stone-600">How?</p>
						<div class="mt-2 flex flex-wrap gap-2">
							{#each contactMethods as { method, icon, label }}
								<button
									type="button"
									onclick={() => (selectedMethod = selectedMethod === method ? undefined : method)}
									class="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition-all {selectedMethod === method
										? 'bg-amber-100 ring-2 ring-amber-400'
										: 'bg-stone-100 hover:bg-stone-200'}"
								>
									<span>{icon}</span>
									<span>{label}</span>
								</button>
							{/each}
						</div>
					</div>
				{/if}

				<!-- Actions -->
				<div class="mt-6 flex gap-3">
					{#if editingHistoryIndex !== null}
						<button
							type="button"
							onclick={deleteHistoryEntry}
							class="rounded-xl border border-red-200 px-4 py-3 text-center font-medium text-red-600 hover:bg-red-50"
						>
							Delete
						</button>
					{/if}
					<button
						type="button"
						onclick={closeAddHistory}
						class="flex-1 rounded-xl border border-stone-200 py-3 text-center font-medium text-stone-600 hover:bg-stone-50"
					>
						Cancel
					</button>
					<button
						type="button"
						onclick={saveHistoryEntry}
						disabled={editingHistoryIndex !== null ? (!historyDate || !historyNote.trim()) : !logDate}
						class="flex-1 rounded-xl bg-amber-500 py-3 text-center font-medium text-white shadow-sm hover:bg-amber-600 active:bg-amber-700 disabled:opacity-50"
					>
						{editingHistoryIndex !== null ? 'Save' : 'Add'}
					</button>
				</div>
			</BottomSheetModal>

			<!-- Tag Picker Modal -->
			<BottomSheetModal open={showTagPicker} onClose={closeTagPicker}>
				<h2 class="text-lg font-semibold text-stone-800">Manage Tags</h2>

				<!-- Editing a tag -->
				{#if editingTagId}
					{@const editingTag = tagsStore.getById(editingTagId)}
					{#if editingTag}
						<div class="mt-4 rounded-lg border border-stone-200 bg-stone-50 p-4">
							<p class="text-sm font-medium text-stone-600 mb-2">Edit tag</p>
							<div class="flex gap-2">
								<input
									type="text"
									bind:value={editTagName}
									placeholder="Tag name"
									class="flex-1 rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
								/>
								<button
									type="button"
									onclick={saveTagEdit}
									disabled={!editTagName.trim()}
									class="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-600 disabled:opacity-50"
								>
									Save
								</button>
							</div>

							<!-- Color picker for edit -->
							<div class="mt-3 flex flex-wrap gap-2">
								{#each availableColors as color}
									<button
										type="button"
										onclick={() => (editTagColor = color)}
										class="h-6 w-6 rounded-full {TAG_COLORS[color].bg} {editTagColor === color ? 'ring-2 ring-offset-1 ring-stone-400' : ''}"
										title={color}
									></button>
								{/each}
							</div>

							<div class="mt-3 flex gap-2">
								<button
									type="button"
									onclick={cancelTagEdit}
									class="flex-1 rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100"
								>
									Cancel
								</button>
								<button
									type="button"
									onclick={() => deleteTag(editingTagId!)}
									class="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
								>
									Delete
								</button>
							</div>
						</div>
					{/if}
				{/if}

				<!-- Existing tags -->
				{#if tagsStore.all.length > 0 && !editingTagId}
					<div class="mt-4">
						<p class="text-sm text-stone-500 mb-2">Tap to toggle, hold to edit</p>
						<div class="flex flex-wrap gap-2">
							{#each tagsStore.all as tag}
								{@const isSelected = contact?.tags?.includes(tag.id)}
								<button
									type="button"
									onclick={() => toggleTag(tag.id)}
									oncontextmenu={(e) => { e.preventDefault(); startEditingTag(tag); }}
									ontouchstart={(e) => {
										const timer = setTimeout(() => startEditingTag(tag), 500);
										const cleanup = () => { clearTimeout(timer); e.currentTarget?.removeEventListener('touchend', cleanup); e.currentTarget?.removeEventListener('touchmove', cleanup); };
										e.currentTarget?.addEventListener('touchend', cleanup, { once: true });
										e.currentTarget?.addEventListener('touchmove', cleanup, { once: true });
									}}
									class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-medium transition-all {TAG_COLORS[tag.color].bg} {TAG_COLORS[tag.color].text} {isSelected ? 'ring-2 ring-offset-1 ring-stone-400' : 'opacity-60'}"
								>
									{#if isSelected}
										<svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
											<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
										</svg>
									{/if}
									{tag.name}
								</button>
							{/each}
						</div>
					</div>
				{/if}

				<!-- Create new tag -->
				{#if !editingTagId}
				<div class="mt-6 border-t border-stone-100 pt-4">
					<p class="text-sm font-medium text-stone-600 mb-2">Create new tag</p>
					<div class="flex gap-2">
						<input
							type="text"
							bind:value={newTagName}
							placeholder="Tag name"
							class="flex-1 rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
						/>
						<button
							type="button"
							onclick={createAndAddTag}
							disabled={!newTagName.trim()}
							class="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-600 disabled:opacity-50"
						>
							Add
						</button>
					</div>

					<!-- Color picker -->
					<div class="mt-3 flex flex-wrap gap-2">
						{#each availableColors as color}
							<button
								type="button"
								onclick={() => (newTagColor = color)}
								class="h-6 w-6 rounded-full {TAG_COLORS[color].bg} {newTagColor === color ? 'ring-2 ring-offset-1 ring-stone-400' : ''}"
								title={color}
							></button>
						{/each}
					</div>
				</div>
				{/if}

				<button
					type="button"
					onclick={closeTagPicker}
					class="mt-6 w-full rounded-xl bg-amber-500 py-3 text-center font-medium text-white shadow-sm hover:bg-amber-600"
				>
					Done
				</button>
			</BottomSheetModal>
		</div>
	</div>
{:else}
	<div class="flex min-h-screen items-center justify-center bg-stone-100">
		<div class="text-center">
			<p class="text-stone-500">Contact not found</p>
			<button
				type="button"
				onclick={() => goto('/')}
				class="mt-4 rounded-lg bg-amber-500 px-4 py-2 text-white hover:bg-amber-600"
			>
				Go back
			</button>
		</div>
	</div>
{/if}
