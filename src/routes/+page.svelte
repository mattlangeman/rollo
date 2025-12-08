<script lang="ts">
	import { onMount } from 'svelte';
	import { contactsStore } from '$lib/stores/contacts.svelte';
	import { sampleContacts } from '$lib/data/sampleContacts';
	import Header from '$lib/components/Header.svelte';
	import BubbleCluster from '$lib/components/BubbleCluster.svelte';
	import ContactList from '$lib/components/ContactList.svelte';
	import TabBar from '$lib/components/TabBar.svelte';
	import type { Contact } from '$lib/types/contact';

	let activeTab: 'home' | 'people' | 'settings' = $state('home');
	let bubbleContacts = $state<Contact[]>([]);

	onMount(() => {
		// Initialize store from localStorage
		contactsStore.init();

		// Load sample data if store is empty
		if (contactsStore.all.length === 0) {
			contactsStore.loadSampleData(sampleContacts);
		}
		refreshBubbles();
	});

	function refreshBubbles() {
		bubbleContacts = contactsStore.getBubbleContacts(6);
	}

	function handleContactClick(contact: Contact) {
		// TODO: Navigate to contact detail
		console.log('Contact clicked:', contact.name);
	}

	function handleAddClick() {
		// TODO: Navigate to add contact
		console.log('Add contact clicked');
	}
</script>

<div class="flex h-screen flex-col bg-stone-200">
	<!-- Phone frame for desktop preview -->
	<div
		class="mx-auto flex h-full w-full max-w-sm flex-col overflow-hidden bg-white shadow-2xl sm:my-4 sm:h-auto sm:max-h-[750px] sm:rounded-3xl"
	>
		<Header onaddclick={handleAddClick} />

		<main class="flex flex-1 flex-col overflow-hidden">
			<BubbleCluster
				contacts={bubbleContacts}
				oncontactclick={handleContactClick}
				onrefresh={refreshBubbles}
			/>

			<div class="flex-1 overflow-y-auto">
				<ContactList contacts={contactsStore.active} oncontactclick={handleContactClick} />
			</div>
		</main>

		<TabBar active={activeTab} onchange={(tab) => (activeTab = tab)} />
	</div>
</div>
