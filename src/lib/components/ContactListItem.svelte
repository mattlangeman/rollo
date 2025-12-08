<script lang="ts">
	import type { Contact } from '$lib/types/contact';
	import { getUrgencyLevel, formatLastContacted } from '$lib/utils/urgency';

	interface Props {
		contact: Contact;
		onclick?: () => void;
	}

	let { contact, onclick }: Props = $props();

	const urgencyLevel = $derived(getUrgencyLevel(contact));
	const lastContactedText = $derived(formatLastContacted(contact.lastContacted));

	const statusColors = {
		'on-track': 'bg-emerald-400',
		'due-soon': 'bg-amber-400',
		overdue: 'bg-red-400'
	};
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
		<div
			class="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white {statusColors[urgencyLevel]}"
		></div>
	</div>

	<div class="min-w-0 flex-1">
		<h3 class="truncate font-semibold text-stone-800">{contact.name}</h3>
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
