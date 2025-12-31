<script lang="ts">
	import { goto } from '$app/navigation';
	import { contactsStore } from '$lib/stores/contacts.svelte';
	import { tagsStore } from '$lib/stores/tags.svelte';
	import { TAG_COLORS } from '$lib/types/contact';
	import BottomSheetModal from './BottomSheetModal.svelte';
	import type { Contact } from '$lib/types/contact';

	interface Props {
		open: boolean;
		onclose: () => void;
	}

	let { open, onclose }: Props = $props();

	let searchQuery = $state('');
	let inputElement = $state<HTMLInputElement | null>(null);

	// Focus input when modal opens
	$effect(() => {
		if (open && inputElement) {
			setTimeout(() => inputElement?.focus(), 100);
		}
	});

	// Search across all contacts (active, someday, pool)
	const searchResults = $derived.by(() => {
		const allContacts = contactsStore.all;

		if (!searchQuery.trim()) {
			// Show recent/active contacts when no query
			return allContacts
				.filter((c) => c.state === 'active' || c.state === 'someday')
				.sort((a, b) => {
					// Sort by last contacted, most recent first
					const aDate = a.history?.[0]?.date ?? '1970-01-01';
					const bDate = b.history?.[0]?.date ?? '1970-01-01';
					return bDate.localeCompare(aDate);
				})
				.slice(0, 15);
		}

		const query = searchQuery.toLowerCase();
		return allContacts
			.filter((c) => c.name.toLowerCase().includes(query))
			.sort((a, b) => {
				// Prioritize: active > someday > pool
				const stateOrder = { active: 0, someday: 1, pool: 2 };
				const aOrder = stateOrder[a.state] ?? 3;
				const bOrder = stateOrder[b.state] ?? 3;
				if (aOrder !== bOrder) return aOrder - bOrder;
				return a.name.localeCompare(b.name);
			})
			.slice(0, 20);
	});

	function handleContactSelect(contact: Contact) {
		goto(`/contacts/${contact.id}`);
		handleClose();
	}

	function handleClose() {
		searchQuery = '';
		onclose();
	}

	function getStateLabel(state: string): string {
		switch (state) {
			case 'active':
				return 'Active';
			case 'someday':
				return 'Someday';
			case 'pool':
				return 'Pool';
			default:
				return '';
		}
	}

	function getStateColor(state: string): string {
		switch (state) {
			case 'active':
				return 'bg-amber-100 text-amber-700';
			case 'someday':
				return 'bg-blue-100 text-blue-700';
			case 'pool':
				return 'bg-stone-100 text-stone-600';
			default:
				return 'bg-stone-100 text-stone-600';
		}
	}

	function getContactTags(contact: Contact) {
		if (!contact.tags || contact.tags.length === 0) return [];
		return tagsStore.getByIds(contact.tags);
	}
</script>

<BottomSheetModal {open} onClose={handleClose} fullHeight>
	<div class="-m-6 flex min-h-0 flex-1 flex-col">
		<!-- Header -->
		<div class="flex items-center justify-between border-b border-stone-100 px-4 py-3">
			<h2 class="text-lg font-semibold text-stone-800">Search</h2>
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

		<!-- Search input -->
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
					bind:this={inputElement}
					type="text"
					placeholder="Search contacts..."
					bind:value={searchQuery}
					class="w-full rounded-lg border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-100"
				/>
			</div>
		</div>

		<!-- Results -->
		<div class="flex-1 overflow-y-auto">
			{#if searchResults.length > 0}
				{#if !searchQuery.trim()}
					<div class="px-4 py-2">
						<p class="text-xs font-medium uppercase tracking-wide text-stone-400">Recent</p>
					</div>
				{/if}
				{#each searchResults as contact (contact.id)}
					{@const tags = getContactTags(contact)}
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
						<div class="min-w-0 flex-1">
							<div class="flex items-center gap-2">
								<span class="font-medium text-stone-800">{contact.name}</span>
								<span
									class="rounded-full px-1.5 py-0.5 text-xs font-medium {getStateColor(
										contact.state
									)}"
								>
									{getStateLabel(contact.state)}
								</span>
							</div>
							{#if tags.length > 0}
								<div class="mt-0.5 flex gap-1">
									{#each tags.slice(0, 3) as tag (tag.id)}
										<span
											class="rounded-full px-1.5 py-0.5 text-xs {TAG_COLORS[tag.color].bg} {TAG_COLORS[tag.color].text}"
										>
											{tag.name}
										</span>
									{/each}
									{#if tags.length > 3}
										<span class="text-xs text-stone-400">+{tags.length - 3}</span>
									{/if}
								</div>
							{/if}
						</div>
						<svg
							class="h-5 w-5 flex-shrink-0 text-stone-300"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							viewBox="0 0 24 24"
						>
							<path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
						</svg>
					</button>
				{/each}
			{:else if searchQuery.trim()}
				<div class="px-4 py-12 text-center">
					<div class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-stone-100">
						<svg
							class="h-6 w-6 text-stone-400"
							fill="none"
							stroke="currentColor"
							stroke-width="1.5"
							viewBox="0 0 24 24"
						>
							<path
								stroke-linecap="round"
								stroke-linejoin="round"
								d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
							/>
						</svg>
					</div>
					<p class="text-sm text-stone-500">No contacts found matching "{searchQuery}"</p>
				</div>
			{:else}
				<div class="px-4 py-12 text-center">
					<p class="text-sm text-stone-500">Start typing to search your contacts</p>
				</div>
			{/if}
		</div>
	</div>
</BottomSheetModal>
