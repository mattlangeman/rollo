<script lang="ts">
	import type { Kid, RelationshipFields } from '$lib/types/contact';
	import { calculateKidAge } from '$lib/utils/kids';
	import Chip from './Chip.svelte';
	import BottomSheetModal from './BottomSheetModal.svelte';
	import RelationshipFieldsComponent from './RelationshipFields.svelte';

	interface Props {
		kid: Kid;
		onUpdate?: (kid: Kid) => void;
		onRemove?: () => void;
	}

	let { kid, onUpdate, onRemove }: Props = $props();

	let showModal = $state(false);

	// Edit state - copies of the data for the modal
	let editedName = $state('');
	let editedData = $state<Partial<RelationshipFields>>({});

	const age = $derived(calculateKidAge(kid));
	const displayText = $derived(age !== undefined ? `${kid.name} (${age})` : kid.name);

	function openModal() {
		editedName = kid.name;
		editedData = {
			notes: kid.notes,
			birthDate: kid.birthDate,
			birthYear: kid.birthYear,
			ageAsOf: kid.ageAsOf,
			occupation: kid.occupation,
			customFields: kid.customFields
		};
		showModal = true;
	}

	function closeModal() {
		showModal = false;
	}

	function handleNameChange(name: string) {
		editedName = name;
	}

	function handleDataChange(data: Partial<RelationshipFields>) {
		editedData = data;
	}

	function saveChanges() {
		if (!editedName.trim()) return;
		const updated: Kid = {
			name: editedName.trim(),
			...editedData,
			linkedContactId: kid.linkedContactId
		};
		onUpdate?.(updated);
		showModal = false;
	}

	function handleRemove() {
		onRemove?.();
		showModal = false;
	}
</script>

<Chip text={displayText} onclick={openModal} />

<!-- Edit Modal -->
<BottomSheetModal open={showModal} onClose={closeModal}>
	<h2 class="text-lg font-semibold text-stone-800">Edit Kid</h2>

	<RelationshipFieldsComponent
		name={editedName}
		data={editedData}
		defaultFields={['age', 'notes']}
		onNameChange={handleNameChange}
		onDataChange={handleDataChange}
	/>

	<!-- Actions -->
	<div class="mt-6 space-y-3">
		<div class="flex gap-3">
			<button
				type="button"
				onclick={closeModal}
				class="flex-1 rounded-xl border border-stone-200 py-3 text-center font-medium text-stone-600 hover:bg-stone-50"
			>
				Cancel
			</button>
			<button
				type="button"
				onclick={saveChanges}
				class="flex-1 rounded-xl bg-amber-500 py-3 text-center font-medium text-white shadow-sm hover:bg-amber-600 active:bg-amber-700"
			>
				Save
			</button>
		</div>
		<button
			type="button"
			onclick={handleRemove}
			class="w-full py-2 text-center text-sm text-red-500 hover:text-red-600"
		>
			Remove
		</button>
	</div>
</BottomSheetModal>
