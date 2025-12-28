<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { contactsStore } from '$lib/stores/contacts.svelte';
	import { sampleContacts } from '$lib/data/sampleContacts';
	import { daysUntilDue, formatLastContacted, getUrgencyLevel } from '$lib/utils/urgency';
	import type { Contact, ContactMethod, Cadence, Kid, Partner, RelationshipFields } from '$lib/types/contact';
	import RelationshipFieldsComponent from '$lib/components/RelationshipFields.svelte';
	import KidChip from '$lib/components/KidChip.svelte';
	import PartnerChip from '$lib/components/PartnerChip.svelte';
	import BottomSheetModal from '$lib/components/BottomSheetModal.svelte';

	let contact = $state<Contact | null>(null);
	let selectedMethod = $state<ContactMethod | undefined>(undefined);
	let logNote = $state('');
	let showCadencePicker = $state(false);
	let showSnoozePicker = $state(false);
	let showDatePicker = $state(false);
	let selectedDate = $state('');
	let showReachOutModal = $state(false);
	let showAddDetailPicker = $state(false);
	let showRemoveConfirm = $state(false);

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
	$effect(() => {
		const id = $page.params.id;
		if (id) {
			contact = contactsStore.getById(id) ?? null;
		}
	});

	function openReachOutModal() {
		selectedMethod = contact?.preferredMethod;
		logNote = '';
		showReachOutModal = true;
	}

	function closeReachOutModal() {
		showReachOutModal = false;
		selectedMethod = undefined;
		logNote = '';
	}

	function handleLogContact() {
		if (!contact) return;
		contactsStore.logContact(contact.id, selectedMethod, logNote || undefined);
		closeReachOutModal();
		goto('/');
	}

	function handleSnooze(days: number) {
		if (!contact) return;
		contactsStore.snooze(contact.id, days);
		showSnoozePicker = false;
		showDatePicker = false;
		goto('/');
	}

	function openDatePicker() {
		// Set initial date to current snooze date or tomorrow
		if (contact?.snoozedUntil && contact.snoozedUntil > new Date()) {
			selectedDate = formatDateForInput(contact.snoozedUntil);
		} else {
			const tomorrow = new Date();
			tomorrow.setDate(tomorrow.getDate() + 1);
			selectedDate = formatDateForInput(tomorrow);
		}
		showDatePicker = true;
		showSnoozePicker = false;
	}

	function formatDateForInput(date: Date): string {
		return date.toISOString().split('T')[0];
	}

	function getMinDate(): string {
		const tomorrow = new Date();
		tomorrow.setDate(tomorrow.getDate() + 1);
		return formatDateForInput(tomorrow);
	}

	function handleDateSelect() {
		if (!contact || !selectedDate) return;
		const date = new Date(selectedDate + 'T12:00:00');
		contactsStore.update(contact.id, { snoozedUntil: date });
		showDatePicker = false;
		goto('/');
	}

	function closeDatePicker() {
		showDatePicker = false;
		selectedDate = '';
	}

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

	function handleRemove() {
		if (!contact) return;
		contactsStore.changeState(contact.id, 'pool');
		goto('/');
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

	function formatDate(date: Date): string {
		return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
	}

	function getMethodLabel(method?: ContactMethod): string {
		if (!method) return '';
		const found = contactMethods.find((m) => m.method === method);
		return found ? found.label : method;
	}
</script>

{#if contact}
	<div class="flex h-dvh flex-col bg-stone-100 sm:h-auto sm:min-h-screen">
		<!-- Phone frame for desktop preview -->
		<div
			class="relative flex h-full w-full flex-col overflow-hidden bg-white sm:mx-auto sm:my-4 sm:h-auto sm:max-h-[800px] sm:max-w-sm sm:rounded-3xl sm:shadow-2xl"
		>
			<!-- Header -->
			<div class="relative bg-gradient-to-b from-amber-50 to-white px-4 pb-2 pt-2">
				<button
					type="button"
					onclick={() => goto('/')}
					class="absolute left-4 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-stone-600 shadow-sm"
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

					<!-- Name -->
					<h1 class="mt-2 text-xl font-semibold text-stone-800">{contact.name}</h1>

					<!-- Cadence (tappable) -->
					<div class="relative mt-1">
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
						<div class="space-y-3">
							{#each [...contact.contactHistory].reverse().slice(0, 10) as log}
								<div class="flex gap-3">
									<div class="text-sm text-stone-400">{formatDate(log.date)}</div>
									<div class="flex-1">
										<div class="text-sm text-stone-600">
											{log.method ? getMethodLabel(log.method) : 'Contact'}
										</div>
										{#if log.note}
											<p class="mt-0.5 text-sm text-stone-500">"{log.note}"</p>
										{/if}
									</div>
								</div>
							{/each}
						</div>
					{:else}
						<p class="text-sm text-stone-400">No contact history yet</p>
					{/if}
				</div>

				<!-- Bottom actions -->
				<div class="px-4 py-4">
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
						<span>🗑️</span>
						<span>Remove from Rollo</span>
					</button>
				</div>
			</div>

			<!-- Reach Out Modal -->
			<BottomSheetModal open={showReachOutModal} onClose={closeReachOutModal}>
				<h2 class="text-lg font-semibold text-stone-800">Log contact with {contact.name}</h2>

				<!-- Method picker -->
				<p class="mt-4 text-sm text-stone-500">How did you reach out?</p>
				<div class="mt-2 flex justify-start gap-2">
					{#each contactMethods as { method, icon, label }}
						<button
							type="button"
							onclick={() => (selectedMethod = selectedMethod === method ? undefined : method)}
							class="flex h-12 w-12 flex-col items-center justify-center rounded-xl text-lg transition-all {selectedMethod === method
								? 'bg-amber-100 ring-2 ring-amber-400'
								: 'bg-stone-100 hover:bg-stone-200'}"
							title={label}
						>
							<span>{icon}</span>
							<span class="mt-0.5 text-[10px] text-stone-500">{label}</span>
						</button>
					{/each}
				</div>

				<!-- Note input -->
				<p class="mt-4 text-sm text-stone-500">Any notes? (optional)</p>
				<textarea
					bind:value={logNote}
					placeholder="What did you talk about?"
					rows="2"
					class="mt-2 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm placeholder:text-stone-400 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
				></textarea>

				<!-- Actions -->
				<div class="mt-6 flex gap-3">
					<button
						type="button"
						onclick={closeReachOutModal}
						class="flex-1 rounded-xl border border-stone-200 py-3 text-center font-medium text-stone-600 hover:bg-stone-50"
					>
						Cancel
					</button>
					<button
						type="button"
						onclick={handleLogContact}
						class="flex-1 rounded-xl bg-amber-500 py-3 text-center font-medium text-white shadow-sm hover:bg-amber-600 active:bg-amber-700"
					>
						Done
					</button>
				</div>
			</BottomSheetModal>

			<!-- Remove Confirmation Modal -->
			<BottomSheetModal open={showRemoveConfirm} onClose={() => (showRemoveConfirm = false)}>
				<h2 class="text-lg font-semibold text-stone-800">Remove {contact.name}?</h2>
				<p class="mt-2 text-sm text-stone-500">
					They'll be moved back to your contacts pool. You can add them again later.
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
						class="flex-1 rounded-xl bg-red-500 py-3 text-center font-medium text-white shadow-sm hover:bg-red-600 active:bg-red-700"
					>
						Remove
					</button>
				</div>
			</BottomSheetModal>

			<!-- Date Picker Modal -->
			<BottomSheetModal open={showDatePicker} onClose={closeDatePicker} centered closeOnBackdropClick={false}>
				<h2 class="text-lg font-semibold text-stone-800">Pick a date</h2>
				<p class="mt-1 text-sm text-stone-500">When should we remind you?</p>

				<div class="mt-4">
					<input
						type="date"
						bind:value={selectedDate}
						min={getMinDate()}
						class="w-full rounded-lg border border-stone-200 px-4 py-3 text-base focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
					/>
				</div>

				<div class="mt-6 flex gap-3">
					<button
						type="button"
						onclick={closeDatePicker}
						class="flex-1 rounded-xl border border-stone-200 py-3 text-center font-medium text-stone-600 hover:bg-stone-50"
					>
						Cancel
					</button>
					<button
						type="button"
						onclick={handleDateSelect}
						disabled={!selectedDate}
						class="flex-1 rounded-xl bg-amber-500 py-3 text-center font-medium text-white shadow-sm hover:bg-amber-600 active:bg-amber-700 disabled:opacity-50"
					>
						Set reminder
					</button>
				</div>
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
							bind:value={newKidAgeMode}
							onchange={() => (newKidAgeValue = '')}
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
								bind:value={newKidAgeValue}
								placeholder="e.g. 7"
								min="0"
								max="120"
								class="flex-1 rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
							/>
						{:else if newKidAgeMode === 'year'}
							<input
								type="number"
								bind:value={newKidAgeValue}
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
