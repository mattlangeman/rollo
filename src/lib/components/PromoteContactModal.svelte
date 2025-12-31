<script lang="ts">
	import { goto } from '$app/navigation';
	import { contactsStore } from '$lib/stores/contacts.svelte';
	import {
		deviceContacts,
		type DeviceContact,
		type PermissionStatus
	} from '$lib/services/deviceContacts';
	import BottomSheetModal from './BottomSheetModal.svelte';
	import type { Contact, Cadence } from '$lib/types/contact';

	interface Props {
		open: boolean;
		onclose: () => void;
	}

	let { open, onclose }: Props = $props();

	type ModalStep = 'search' | 'promote' | 'create';

	let step = $state<ModalStep>('search');
	let searchQuery = $state('');
	let selectedContact = $state<Contact | null>(null);
	let selectedDeviceContact = $state<DeviceContact | null>(null);
	let selectedCadence = $state<Cadence>('monthly');

	// New contact form
	let newContactName = $state('');

	// Device contacts state
	let deviceContactResults = $state<DeviceContact[]>([]);
	let permissionStatus = $state<PermissionStatus>('prompt');
	let isLoadingDeviceContacts = $state(false);

	const cadenceOptions: { value: Cadence; label: string }[] = [
		{ value: 'weekly', label: 'Weekly' },
		{ value: 'monthly', label: 'Monthly' },
		{ value: 'quarterly', label: 'Quarterly' },
		{ value: 'yearly', label: 'Yearly' }
	];

	// Initialize device contacts when modal opens
	$effect(() => {
		if (open) {
			initializeDeviceContacts();
		}
	});

	// Search device contacts when query changes
	$effect(() => {
		if (open && permissionStatus === 'granted') {
			searchDeviceContacts(searchQuery);
		}
	});

	async function initializeDeviceContacts() {
		if (!deviceContacts.isAvailable()) {
			permissionStatus = 'unavailable';
			return;
		}

		deviceContacts.clearCache();
		permissionStatus = await deviceContacts.checkPermission();

		if (permissionStatus === 'granted') {
			await searchDeviceContacts(searchQuery);
		}
	}

	async function handleRequestPermission() {
		isLoadingDeviceContacts = true;
		permissionStatus = await deviceContacts.requestPermission();

		if (permissionStatus === 'granted') {
			await searchDeviceContacts(searchQuery);
		}
		isLoadingDeviceContacts = false;
	}

	async function searchDeviceContacts(query: string) {
		if (permissionStatus !== 'granted') return;

		isLoadingDeviceContacts = true;
		deviceContactResults = await deviceContacts.searchContacts(query, 20);
		isLoadingDeviceContacts = false;
	}

	// Get device contact IDs already in Rollo (for deduplication)
	const existingDeviceIds = $derived(
		new Set(
			contactsStore.all
				.filter((c) => c.deviceContactId)
				.map((c) => c.deviceContactId)
		)
	);

	// Filter pool contacts by search query
	const filteredPoolContacts = $derived.by(() => {
		const pool = contactsStore.pool;
		if (!searchQuery.trim()) {
			return pool.slice(0, 10);
		}
		const query = searchQuery.toLowerCase();
		return pool.filter((c) => c.name.toLowerCase().includes(query)).slice(0, 10);
	});

	// Filter device contacts (exclude those already in Rollo)
	const filteredDeviceContacts = $derived(
		deviceContactResults.filter((dc) => !existingDeviceIds.has(dc.contactId)).slice(0, 15)
	);

	function handleContactSelect(contact: Contact) {
		selectedContact = contact;
		selectedDeviceContact = null;
		step = 'promote';
	}

	function handleDeviceContactSelect(deviceContact: DeviceContact) {
		selectedDeviceContact = deviceContact;
		selectedContact = null;
		step = 'promote';
	}

	function handlePromoteToActive() {
		if (selectedContact) {
			// Existing pool contact - just change state
			contactsStore.changeState(selectedContact.id, 'active', selectedCadence);
		} else if (selectedDeviceContact) {
			// New contact from device - create and add
			contactsStore.add({
				name: selectedDeviceContact.displayName,
				photo: selectedDeviceContact.photoThumbnail,
				state: 'active',
				cadence: selectedCadence,
				source: 'device',
				deviceContactId: selectedDeviceContact.contactId
			});
		}
		handleClose();
	}

	function handlePromoteToSomeday() {
		if (selectedContact) {
			contactsStore.changeState(selectedContact.id, 'someday');
		} else if (selectedDeviceContact) {
			contactsStore.add({
				name: selectedDeviceContact.displayName,
				photo: selectedDeviceContact.photoThumbnail,
				state: 'someday',
				source: 'device',
				deviceContactId: selectedDeviceContact.contactId
			});
		}
		handleClose();
	}

	function handleBackToSearch() {
		step = 'search';
		selectedContact = null;
		selectedDeviceContact = null;
	}

	function handleCreateNew() {
		step = 'create';
		newContactName = searchQuery;
	}

	function handleCreateAndAddActive() {
		if (!newContactName.trim()) return;
		const contact = contactsStore.add({
			name: newContactName.trim(),
			state: 'active',
			cadence: selectedCadence,
			source: 'manual'
		});
		goto(`/contacts/${contact.id}`);
		handleClose();
	}

	function handleCreateAndAddSomeday() {
		if (!newContactName.trim()) return;
		const contact = contactsStore.add({
			name: newContactName.trim(),
			state: 'someday',
			source: 'manual'
		});
		goto(`/contacts/${contact.id}`);
		handleClose();
	}

	function handleClose() {
		// Reset state when closing
		step = 'search';
		searchQuery = '';
		selectedContact = null;
		selectedDeviceContact = null;
		selectedCadence = 'monthly';
		newContactName = '';
		deviceContactResults = [];
		onclose();
	}

	// Computed display values for promote step
	const promoteDisplayName = $derived(
		selectedContact?.name ?? selectedDeviceContact?.displayName ?? ''
	);
	const promoteDisplayPhoto = $derived(
		selectedContact?.photo ?? selectedDeviceContact?.photoThumbnail
	);
	const promoteSourceLabel = $derived(
		selectedContact ? 'Currently in Pool' : 'From your phone contacts'
	);
</script>

<BottomSheetModal {open} onClose={handleClose} fullHeight>
	<!-- Use negative margins to extend content to edges, then add back padding where needed -->
	<div class="-m-6 flex min-h-0 flex-1 flex-col">
		{#if step === 'search'}
			<!-- Search step -->
			<div class="flex items-center justify-between border-b border-stone-100 px-4 py-3">
				<h2 class="text-lg font-semibold text-stone-800">Add Contact</h2>
				<button
					type="button"
					class="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600"
					onclick={handleClose}
					aria-label="Close"
				>
					<svg
						class="h-6 w-6"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						viewBox="0 0 24 24"
					>
						<path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
					</svg>
				</button>
			</div>

			<div class="px-4 py-3">
				<div class="relative">
					<svg
						class="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						viewBox="0 0 24 24"
					>
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
						/>
					</svg>
					<input
						type="text"
						placeholder="Search your contacts..."
						bind:value={searchQuery}
						class="w-full rounded-lg border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-100"
					/>
				</div>
			</div>

			<div class="flex-1 overflow-y-auto">
				<!-- Permission banner for device contacts -->
				{#if permissionStatus === 'prompt'}
					<button
						type="button"
						class="mx-4 mb-3 flex items-center gap-3 rounded-lg bg-amber-50 px-4 py-3 text-left transition-colors hover:bg-amber-100"
						onclick={handleRequestPermission}
						disabled={isLoadingDeviceContacts}
					>
						<div class="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100">
							<svg
								class="h-5 w-5 text-amber-600"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								viewBox="0 0 24 24"
							>
								<path
									stroke-linecap="round"
									stroke-linejoin="round"
									d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"
								/>
							</svg>
						</div>
						<div class="flex-1">
							<p class="font-medium text-amber-800">Search phone contacts</p>
							<p class="text-sm text-amber-600">Tap to allow access</p>
						</div>
					</button>
				{:else if permissionStatus === 'denied'}
					<div class="mx-4 mb-3 rounded-lg bg-stone-100 px-4 py-3">
						<p class="text-sm text-stone-600">
							Contact access denied. Enable in device settings to search phone contacts.
						</p>
					</div>
				{/if}

				<!-- Pool contacts section -->
				{#if filteredPoolContacts.length > 0}
					<div class="px-4 py-2">
						<p class="text-xs font-medium uppercase tracking-wide text-stone-400">In Rollo</p>
					</div>
					{#each filteredPoolContacts as contact (contact.id)}
						<button
							type="button"
							class="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-stone-50 active:bg-stone-100"
							onclick={() => handleContactSelect(contact)}
						>
							{#if contact.photo}
								<img
									src={contact.photo}
									alt={contact.name}
									class="h-10 w-10 rounded-full object-cover"
								/>
							{:else}
								<div
									class="flex h-10 w-10 items-center justify-center rounded-full bg-stone-200 text-sm font-medium text-stone-500"
								>
									{contact.name.charAt(0).toUpperCase()}
								</div>
							{/if}
							<span class="font-medium text-stone-800">{contact.name}</span>
						</button>
					{/each}
				{/if}

				<!-- Device contacts section -->
				{#if permissionStatus === 'granted'}
					{#if isLoadingDeviceContacts}
						<div class="px-4 py-2">
							<p class="text-xs font-medium uppercase tracking-wide text-stone-400">From Phone</p>
						</div>
						<div class="px-4 py-6 text-center text-sm text-stone-400">Loading contacts...</div>
					{:else if filteredDeviceContacts.length > 0}
						<div class="px-4 py-2">
							<p class="text-xs font-medium uppercase tracking-wide text-stone-400">From Phone</p>
						</div>
						{#each filteredDeviceContacts as deviceContact (deviceContact.contactId)}
							<button
								type="button"
								class="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-stone-50 active:bg-stone-100"
								onclick={() => handleDeviceContactSelect(deviceContact)}
							>
								{#if deviceContact.photoThumbnail}
									<img
										src={deviceContact.photoThumbnail}
										alt={deviceContact.displayName}
										class="h-10 w-10 rounded-full object-cover"
									/>
								{:else}
									<div
										class="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-sm font-medium text-blue-500"
									>
										{deviceContact.displayName.charAt(0).toUpperCase()}
									</div>
								{/if}
								<div class="min-w-0 flex-1">
									<span class="font-medium text-stone-800">{deviceContact.displayName}</span>
									{#if deviceContact.phoneNumbers?.[0] || deviceContact.emails?.[0]}
										<p class="truncate text-sm text-stone-500">
											{deviceContact.phoneNumbers?.[0]?.number ?? deviceContact.emails?.[0]?.address}
										</p>
									{/if}
								</div>
							</button>
						{/each}
					{/if}
				{/if}

				<!-- Empty state -->
				{#if filteredPoolContacts.length === 0 && filteredDeviceContacts.length === 0 && searchQuery.trim() && !isLoadingDeviceContacts}
					<div class="px-4 py-8 text-center text-sm text-stone-500">
						No contacts found matching "{searchQuery}"
					</div>
				{/if}
			</div>

			<!-- Create new option -->
			<div class="border-t border-stone-100 p-4">
				<button
					type="button"
					class="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-stone-300 py-3 text-sm font-medium text-stone-600 transition-colors hover:border-amber-400 hover:bg-amber-50 hover:text-amber-700"
					onclick={handleCreateNew}
				>
					<svg
						class="h-5 w-5"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						viewBox="0 0 24 24"
					>
						<path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
					</svg>
					Create new contact
				</button>
			</div>
		{:else if step === 'promote'}
			<!-- Promote step -->
			<div class="flex items-center gap-3 border-b border-stone-100 px-4 py-3">
				<button
					type="button"
					class="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600"
					onclick={handleBackToSearch}
					aria-label="Back"
				>
					<svg
						class="h-5 w-5"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						viewBox="0 0 24 24"
					>
						<path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
					</svg>
				</button>
				<h2 class="text-lg font-semibold text-stone-800">Add {promoteDisplayName}</h2>
			</div>

			<div class="flex-1 overflow-y-auto p-4">
				<!-- Contact preview -->
				<div class="mb-6 flex items-center gap-3">
					{#if promoteDisplayPhoto}
						<img
							src={promoteDisplayPhoto}
							alt={promoteDisplayName}
							class="h-14 w-14 rounded-full object-cover"
						/>
					{:else}
						<div
							class="flex h-14 w-14 items-center justify-center rounded-full bg-stone-200 text-xl font-medium text-stone-500"
						>
							{promoteDisplayName.charAt(0).toUpperCase()}
						</div>
					{/if}
					<div>
						<h3 class="font-semibold text-stone-800">{promoteDisplayName}</h3>
						<p class="text-sm text-stone-500">{promoteSourceLabel}</p>
					</div>
				</div>

				<!-- Add to Active -->
				<div class="mb-4 rounded-lg border border-stone-200 p-4">
					<h4 class="mb-3 font-medium text-stone-800">Add to Active</h4>
					<p class="mb-3 text-sm text-stone-500">Set a reminder cadence to stay in touch</p>

					<div class="mb-4 flex flex-wrap gap-2">
						{#each cadenceOptions as option (option.value)}
							<button
								type="button"
								class="rounded-full px-3 py-1.5 text-sm font-medium transition-colors {selectedCadence ===
								option.value
									? 'bg-amber-500 text-white'
									: 'bg-stone-100 text-stone-600 hover:bg-stone-200'}"
								onclick={() => (selectedCadence = option.value)}
							>
								{option.label}
							</button>
						{/each}
					</div>

					<button
						type="button"
						class="w-full rounded-lg bg-amber-500 py-2.5 font-medium text-white transition-colors hover:bg-amber-600"
						onclick={handlePromoteToActive}
					>
						Add to Active
					</button>
				</div>

				<!-- Add to Someday -->
				<button
					type="button"
					class="w-full rounded-lg border border-stone-200 py-2.5 font-medium text-stone-600 transition-colors hover:bg-stone-50"
					onclick={handlePromoteToSomeday}
				>
					Add to Someday instead
				</button>
			</div>
		{:else if step === 'create'}
			<!-- Create new contact step -->
			<div class="flex items-center gap-3 border-b border-stone-100 px-4 py-3">
				<button
					type="button"
					class="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600"
					onclick={handleBackToSearch}
					aria-label="Back"
				>
					<svg
						class="h-5 w-5"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						viewBox="0 0 24 24"
					>
						<path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
					</svg>
				</button>
				<h2 class="text-lg font-semibold text-stone-800">Create New Contact</h2>
			</div>

			<div class="flex-1 overflow-y-auto p-4">
				<div class="mb-6">
					<label for="contact-name" class="mb-1.5 block text-sm font-medium text-stone-700">
						Name
					</label>
					<input
						id="contact-name"
						type="text"
						placeholder="Enter name..."
						bind:value={newContactName}
						class="w-full rounded-lg border border-stone-200 bg-white px-4 py-2.5 text-stone-800 placeholder:text-stone-400 focus:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-100"
					/>
				</div>

				<!-- Add to Active -->
				<div class="mb-4 rounded-lg border border-stone-200 p-4">
					<h4 class="mb-3 font-medium text-stone-800">Add to Active</h4>

					<div class="mb-4 flex flex-wrap gap-2">
						{#each cadenceOptions as option (option.value)}
							<button
								type="button"
								class="rounded-full px-3 py-1.5 text-sm font-medium transition-colors {selectedCadence ===
								option.value
									? 'bg-amber-500 text-white'
									: 'bg-stone-100 text-stone-600 hover:bg-stone-200'}"
								onclick={() => (selectedCadence = option.value)}
							>
								{option.label}
							</button>
						{/each}
					</div>

					<button
						type="button"
						class="w-full rounded-lg bg-amber-500 py-2.5 font-medium text-white transition-colors hover:bg-amber-600 disabled:opacity-50"
						onclick={handleCreateAndAddActive}
						disabled={!newContactName.trim()}
					>
						Create & Add to Active
					</button>
				</div>

				<!-- Add to Someday -->
				<button
					type="button"
					class="w-full rounded-lg border border-stone-200 py-2.5 font-medium text-stone-600 transition-colors hover:bg-stone-50 disabled:opacity-50"
					onclick={handleCreateAndAddSomeday}
					disabled={!newContactName.trim()}
				>
					Create & Add to Someday
				</button>
			</div>
		{/if}
	</div>
</BottomSheetModal>
