<script lang="ts">
	import type { Contact } from '$lib/types/contact';
	import Bubble from './Bubble.svelte';
	import { getUrgencyScore } from '$lib/utils/urgency';

	interface Props {
		contacts: Contact[];
		oncontactclick?: (contact: Contact) => void;
		onrefresh?: () => void;
	}

	let { contacts, oncontactclick, onrefresh }: Props = $props();

	// Sort contacts by urgency
	const sortedContacts = $derived(
		[...contacts].sort((a, b) => getUrgencyScore(b) - getUrgencyScore(a))
	);
</script>

<div class="relative h-56 w-full overflow-hidden">
	<!-- Gradient background -->
	<div class="absolute inset-0 bg-gradient-to-b from-amber-50 via-orange-50/80 to-white"></div>

	<!-- Decorative blur circles -->
	<div class="absolute left-6 top-6 h-32 w-32 rounded-full bg-amber-200/40 blur-3xl"></div>
	<div class="absolute bottom-12 right-8 h-28 w-28 rounded-full bg-rose-200/30 blur-2xl"></div>
	<div class="absolute right-4 top-20 h-20 w-20 rounded-full bg-orange-200/30 blur-2xl"></div>

	<!-- Bubbles - 3x2 centered grid -->
	<div class="absolute inset-0 flex items-center justify-center">
		<div class="grid grid-cols-3 gap-x-10 gap-y-4">
			{#each sortedContacts.slice(0, 6) as contact}
				<Bubble {contact} onclick={() => oncontactclick?.(contact)} />
			{/each}
		</div>
	</div>

	<!-- Empty state -->
	{#if contacts.length === 0}
		<div class="absolute inset-0 flex flex-col items-center justify-center">
			<p class="text-stone-400">No contacts to reach out to</p>
			<p class="mt-1 text-sm text-stone-400">Add your first person to get started</p>
		</div>
	{/if}

	<!-- Refresh button -->
	<button
		type="button"
		class="absolute bottom-3 right-3 z-50 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-stone-400 shadow-md backdrop-blur-sm transition-all hover:bg-white hover:text-stone-600"
		onclick={onrefresh}
		aria-label="Refresh contacts"
	>
		<svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
			<path
				stroke-linecap="round"
				stroke-linejoin="round"
				d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
			/>
		</svg>
	</button>
</div>
