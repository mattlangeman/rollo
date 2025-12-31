<script lang="ts">
	import { onMount } from 'svelte';
	import { contactsStore } from '$lib/stores/contacts.svelte';
	import { tagsStore } from '$lib/stores/tags.svelte';
	import { sampleContacts } from '$lib/data/sampleContacts';
	import Header from '$lib/components/Header.svelte';
	import TabBar from '$lib/components/TabBar.svelte';
	import PromoteContactModal from '$lib/components/PromoteContactModal.svelte';
	import SearchModal from '$lib/components/SearchModal.svelte';

	let { children } = $props();
	let showPromoteModal = $state(false);
	let showSearchModal = $state(false);

	onMount(() => {
		// Initialize stores from localStorage
		contactsStore.init();
		tagsStore.init();

		// Load sample data if store is empty
		if (contactsStore.all.length === 0) {
			contactsStore.loadSampleData(sampleContacts);
		}
	});

	function handleAddClick() {
		showPromoteModal = true;
	}

	function handlePromoteModalClose() {
		showPromoteModal = false;
	}

	function handleSearchClick() {
		showSearchModal = true;
	}

	function handleSearchModalClose() {
		showSearchModal = false;
	}
</script>

<div class="flex h-dvh flex-col bg-stone-200 sm:h-screen">
	<!-- Phone frame for desktop preview -->
	<div
		class="flex h-full w-full flex-col overflow-hidden bg-white sm:mx-auto sm:my-4 sm:h-auto sm:max-h-[750px] sm:max-w-sm sm:rounded-3xl sm:shadow-2xl"
	>
		<Header onaddclick={handleAddClick} onsearchclick={handleSearchClick} />

		<main class="flex flex-1 flex-col overflow-hidden">
			{@render children()}
		</main>

		<TabBar />

		<PromoteContactModal open={showPromoteModal} onclose={handlePromoteModalClose} />
		<SearchModal open={showSearchModal} onclose={handleSearchModalClose} />
	</div>
</div>
