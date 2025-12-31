<script lang="ts">
	import type { Contact } from '$lib/types/contact';
	import { getEffectiveDueDate } from '$lib/utils/urgency';
	import ContactListItem from './ContactListItem.svelte';

	interface Props {
		contacts: Contact[];
		oncontactclick?: (contact: Contact) => void;
	}

	let { contacts, oncontactclick }: Props = $props();

	// Sort by effective due date (accounts for snooze)
	const sortedContacts = $derived(
		[...contacts].sort((a, b) => {
			const aDue = getEffectiveDueDate(a)?.getTime() ?? Infinity;
			const bDue = getEffectiveDueDate(b)?.getTime() ?? Infinity;
			return aDue - bDue;
		})
	);
</script>

<div class="flex flex-col">
	<!-- Section header -->
	<div class="flex items-center justify-between border-b border-stone-100 bg-gradient-to-b from-amber-50/30 to-white px-5 py-2.5">
		<span class="text-xs font-semibold uppercase tracking-wider text-stone-400">
			Active contacts
		</span>
		<button type="button" class="text-xs font-semibold text-amber-600 hover:text-amber-700">
			View all
		</button>
	</div>

	<!-- Contact list -->
	<div class="flex-1 overflow-y-auto bg-white">
		{#each sortedContacts as contact (contact.id)}
			<ContactListItem {contact} onclick={() => oncontactclick?.(contact)} />
		{/each}

		{#if sortedContacts.length === 0}
			<div class="px-5 py-8 text-center text-stone-400">
				<p>No active contacts yet</p>
			</div>
		{/if}
	</div>
</div>
