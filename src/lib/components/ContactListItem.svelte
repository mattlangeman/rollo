<script lang="ts">
	import type { Contact } from '$lib/types/contact';
	import { getUrgencyLevel, formatLastContacted } from '$lib/utils/urgency';
	import { tagsStore } from '$lib/stores/tags.svelte';
	import TagChip from './TagChip.svelte';

	interface Props {
		contact: Contact;
		onclick?: () => void;
	}

	let { contact, onclick }: Props = $props();

	const urgencyLevel = $derived(getUrgencyLevel(contact));
	const lastContactedText = $derived(formatLastContacted(contact.lastContacted));
	const contactTags = $derived(tagsStore.getByIds(contact.tags || []));

	// Only show indicator for contacts needing attention
	const showIndicator = $derived(urgencyLevel === 'due-soon' || urgencyLevel === 'overdue');
	const indicatorColor = $derived(urgencyLevel === 'overdue' ? 'bg-orange-400' : 'bg-amber-300');
</script>

<button
	type="button"
	class="flex w-full cursor-pointer items-center gap-3 border-b border-stone-50 px-5 py-3 text-left transition-colors hover:bg-stone-50 active:bg-stone-100"
	onclick={onclick}
>
	<div class="relative flex-shrink-0">
		{#if contact.photo}
			<img
				src={contact.photo}
				alt={contact.name}
				class="h-12 w-12 rounded-full object-cover"
			/>
		{:else}
			<div
				class="flex h-12 w-12 items-center justify-center rounded-full bg-stone-200 text-lg font-medium text-stone-500"
			>
				{contact.name.charAt(0).toUpperCase()}
			</div>
		{/if}
		{#if showIndicator}
			<div
				class="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white {indicatorColor}"
			></div>
		{/if}
	</div>

	<div class="min-w-0 flex-1">
		<div class="flex items-center gap-2">
			<h3 class="truncate font-semibold text-stone-800">{contact.name}</h3>
			{#if contactTags.length > 0}
				<div class="flex flex-shrink-0 gap-1">
					{#each contactTags as tag (tag.id)}
						<TagChip {tag} size="sm" />
					{/each}
				</div>
			{/if}
		</div>
		<p class="text-sm text-stone-500">
			{lastContactedText} · {contact.cadence ?? 'no cadence'}
		</p>
	</div>

	<svg
		class="h-5 w-5 text-stone-300"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		viewBox="0 0 24 24"
	>
		<path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
	</svg>
</button>
