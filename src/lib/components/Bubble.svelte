<script lang="ts">
	import type { Contact } from '$lib/types/contact';
	import { daysUntilDue } from '$lib/utils/urgency';

	interface Props {
		contact: Contact;
		onclick?: () => void;
	}

	let { contact, onclick }: Props = $props();

	const isOverdue = $derived((daysUntilDue(contact) ?? 0) < 0);

	// Fixed size for all bubbles
	const size = 68;

	// Days text for hover
	const daysText = $derived(() => {
		const days = daysUntilDue(contact);
		if (days === null) return '';
		if (days < 0) return `${Math.abs(days)} days overdue`;
		if (days === 0) return 'due today';
		return `${days} days`;
	});
</script>

<button
	type="button"
	class="bubble group relative cursor-pointer focus:outline-none"
	style="width: {size}px; height: {size}px;"
	onclick={onclick}
	aria-label="View {contact.name}"
>
	{#if isOverdue}
		<div
			class="urgency-ring absolute rounded-full bg-gradient-to-br from-amber-400 to-orange-400"
			style="width: {size + 8}px; height: {size + 8}px; top: -4px; left: -4px;"
		></div>
	{/if}

	<div
		class="relative overflow-hidden rounded-full border-[3px] border-white shadow-lg"
		style="width: {size}px; height: {size}px;"
	>
		{#if contact.photo}
			<img src={contact.photo} alt={contact.name} class="h-full w-full object-cover" />
		{:else}
			<div
				class="flex h-full w-full items-center justify-center bg-stone-200 text-stone-500"
				style="font-size: {size * 0.4}px;"
			>
				{contact.name.charAt(0).toUpperCase()}
			</div>
		{/if}
	</div>

	<div
		class="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100"
	>
		<span class="rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-stone-600 shadow-sm">
			{contact.name.split(' ')[0]} · {daysText()}
		</span>
	</div>
</button>

<style>
	@keyframes gentle-pulse {
		0%,
		100% {
			opacity: 0.7;
			transform: scale(1);
		}
		50% {
			opacity: 1;
			transform: scale(1.05);
		}
	}

	.urgency-ring {
		animation: gentle-pulse 2s ease-in-out infinite;
	}

	.bubble {
		transition: transform 0.2s ease-out;
	}

	.bubble:hover {
		transform: scale(1.08);
	}

	.bubble:active {
		transform: scale(0.95);
	}
</style>
