<script lang="ts">
	import { goto } from '$app/navigation';
	import { contactsStore } from '$lib/stores/contacts.svelte';
	import BubbleClusterPacked from '$lib/components/BubbleClusterPacked.svelte';
	import ContactList from '$lib/components/ContactList.svelte';
	import type { Contact } from '$lib/types/contact';

	let bubbleContacts = $state<Contact[]>([]);

	// Refresh bubbles when store changes or on mount
	$effect(() => {
		// Track store changes
		const _ = contactsStore.active;
		bubbleContacts = contactsStore.getBubbleContacts(8);
	});

	function handleContactClick(contact: Contact) {
		goto(`/contacts/${contact.id}`);
	}

	function refreshBubbles() {
		bubbleContacts = contactsStore.getBubbleContacts(8);
	}
</script>

<BubbleClusterPacked
	contacts={bubbleContacts}
	oncontactclick={handleContactClick}
	onrefresh={refreshBubbles}
/>

<div class="flex-1 overflow-y-auto">
	<ContactList contacts={contactsStore.active} oncontactclick={handleContactClick} />
</div>
