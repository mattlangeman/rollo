<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { contactsStore } from '$lib/stores/contacts.svelte';
	import { tagsStore } from '$lib/stores/tags.svelte';
	import { TAG_COLORS } from '$lib/types/contact';
	import type { Contact, ContactState } from '$lib/types/contact';
	import ContactListItem from './ContactListItem.svelte';

	type FilterState = ContactState | 'all';

	let searchQuery = $state('');
	let selectedTagIds = $state<string[]>([]);

	// Read active filter from URL
	const activeFilter = $derived.by(() => {
		const tab = $page.url.searchParams.get('tab');
		if (tab === 'someday' || tab === 'pool' || tab === 'active') {
			return tab as FilterState;
		}
		return 'active';
	});

	const filters: { id: FilterState; label: string }[] = [
		{ id: 'active', label: 'Active' },
		{ id: 'someday', label: 'Someday' },
		{ id: 'pool', label: 'Pool' }
	];

	function setFilter(filter: FilterState) {
		goto(`/people?tab=${filter}`, { replaceState: false });
	}

	function toggleTagFilter(tagId: string) {
		if (selectedTagIds.includes(tagId)) {
			selectedTagIds = selectedTagIds.filter(id => id !== tagId);
		} else {
			selectedTagIds = [...selectedTagIds, tagId];
		}
	}

	const filteredContacts = $derived.by(() => {
		let contacts: Contact[];

		switch (activeFilter) {
			case 'active':
				contacts = contactsStore.active;
				break;
			case 'someday':
				contacts = contactsStore.someday;
				break;
			case 'pool':
				contacts = contactsStore.pool;
				break;
			default:
				contacts = contactsStore.all;
		}

		if (searchQuery.trim()) {
			const query = searchQuery.toLowerCase();
			contacts = contacts.filter((c) => c.name.toLowerCase().includes(query));
		}

		// Filter by selected tags (contact must have ALL selected tags)
		if (selectedTagIds.length > 0) {
			contacts = contacts.filter((c) =>
				selectedTagIds.every(tagId => c.tags?.includes(tagId))
			);
		}

		return contacts.sort((a, b) => a.name.localeCompare(b.name));
	});

	function handleContactClick(contact: Contact) {
		goto(`/contacts/${contact.id}`);
	}

	function getEmptyMessage(filter: FilterState): string {
		switch (filter) {
			case 'active':
				return 'No active contacts. Tap + to add someone you want to stay in touch with.';
			case 'someday':
				return 'No someday contacts. These are people you might want to reconnect with later.';
			case 'pool':
				return 'Your pool is empty. Import contacts from your device to get started.';
			default:
				return 'No contacts found.';
		}
	}

	function getFilterCount(filter: FilterState): number {
		switch (filter) {
			case 'active':
				return contactsStore.active.length;
			case 'someday':
				return contactsStore.someday.length;
			case 'pool':
				return contactsStore.pool.length;
			default:
				return contactsStore.all.length;
		}
	}
</script>

<div class="flex h-full flex-col bg-white">
	<!-- Search bar -->
	<div class="border-b border-stone-100 bg-amber-50/30 px-4 py-3">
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
				placeholder="Search contacts..."
				bind:value={searchQuery}
				class="w-full rounded-lg border border-stone-200 bg-white py-2 pl-10 pr-4 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-100"
			/>
		</div>
	</div>

	<!-- Segmented filter -->
	<div class="border-b border-stone-100 px-4 py-3">
		<div class="flex rounded-lg bg-stone-100 p-1">
			{#each filters as filter}
				<button
					type="button"
					class="flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-all {activeFilter ===
					filter.id
						? 'bg-white text-stone-800 shadow-sm'
						: 'text-stone-500 hover:text-stone-700'}"
					onclick={() => setFilter(filter.id)}
				>
					{filter.label}
					<span
						class="ml-1 text-xs {activeFilter === filter.id ? 'text-stone-500' : 'text-stone-400'}"
					>
						{getFilterCount(filter.id)}
					</span>
				</button>
			{/each}
		</div>
	</div>

	<!-- Tag filters -->
	{#if tagsStore.all.length > 0}
		<div class="border-b border-stone-100 px-2 py-1">
			<div class="flex gap-2 overflow-x-auto px-2 py-1">
				{#each tagsStore.all as tag (tag.id)}
					{@const isSelected = selectedTagIds.includes(tag.id)}
					<button
						type="button"
						onclick={() => toggleTagFilter(tag.id)}
						class="inline-flex flex-shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-all {TAG_COLORS[tag.color].bg} {TAG_COLORS[tag.color].text} {isSelected ? 'ring-2 ring-offset-1 ring-stone-400' : 'opacity-60'}"
					>
						{#if isSelected}
							<svg class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
							</svg>
						{/if}
						{tag.name}
					</button>
				{/each}
				{#if selectedTagIds.length > 0}
					<button
						type="button"
						onclick={() => (selectedTagIds = [])}
						class="flex-shrink-0 text-xs text-stone-400 hover:text-stone-600"
					>
						Clear
					</button>
				{/if}
			</div>
		</div>
	{/if}

	<!-- Contact list -->
	<div class="flex-1 overflow-y-auto">
		{#each filteredContacts as contact (contact.id)}
			<ContactListItem {contact} onclick={() => handleContactClick(contact)} />
		{/each}

		{#if filteredContacts.length === 0}
			<div class="px-5 py-12 text-center">
				<div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-stone-100">
					<svg
						class="h-8 w-8 text-stone-400"
						fill="none"
						stroke="currentColor"
						stroke-width="1.5"
						viewBox="0 0 24 24"
					>
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"
						/>
					</svg>
				</div>
				<p class="text-sm text-stone-500">{getEmptyMessage(activeFilter)}</p>
			</div>
		{/if}
	</div>
</div>
