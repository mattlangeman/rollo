<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import type { RelationshipFields, CustomField } from '$lib/types/contact';

	// Field definitions
	type FieldType = 'notes' | 'age' | 'occupation';

	interface FieldDef {
		type: FieldType;
		label: string;
	}

	const AVAILABLE_FIELDS: FieldDef[] = [
		{ type: 'age', label: 'Age' },
		{ type: 'notes', label: 'Notes' },
		{ type: 'occupation', label: 'Occupation' }
	];

	interface Props {
		name: string;
		data: Partial<RelationshipFields>;
		defaultFields?: FieldType[]; // Fields to show by default even if empty
		onNameChange: (name: string) => void;
		onDataChange: (data: Partial<RelationshipFields>) => void;
	}

	let { name, data, defaultFields = [], onNameChange, onDataChange }: Props = $props();

	// Track which optional fields are currently visible
	let visibleFields = new SvelteSet<FieldType>();

	// Age mode state
	type AgeMode = 'age' | 'year' | 'birthday';
	let ageMode = $state<AgeMode>('age');
	let ageValue = $state('');
	let initialized = $state(false);

	// Custom field state
	let showNewCustomField = $state(false);
	let newCustomFieldLabel = $state('');

	// Initialize visible fields and age state from data (runs once)
	$effect(() => {
		if (initialized) return;

		// Add default fields
		defaultFields.forEach((f) => visibleFields.add(f));

		// Add fields that have values
		if (data.notes) visibleFields.add('notes');
		if (data.birthDate || data.birthYear || data.ageAsOf) visibleFields.add('age');
		if (data.occupation) visibleFields.add('occupation');

		// Initialize age mode from data
		if (data.birthDate) {
			ageMode = 'birthday';
			ageValue = data.birthDate;
		} else if (data.birthYear) {
			ageMode = 'year';
			ageValue = data.birthYear.toString();
		} else if (data.ageAsOf) {
			ageMode = 'age';
			ageValue = data.ageAsOf.age.toString();
		}

		initialized = true;
	});

	function addField(type: FieldType) {
		visibleFields.add(type);
	}

	function removeField(type: FieldType) {
		visibleFields.delete(type);
		// Clear the field value
		if (type === 'notes') {
			onDataChange({ ...data, notes: undefined });
		} else if (type === 'age') {
			onDataChange({ ...data, birthDate: undefined, birthYear: undefined, ageAsOf: undefined });
			ageValue = '';
		} else if (type === 'occupation') {
			onDataChange({ ...data, occupation: undefined });
		}
	}

	function handleNotesChange(value: string) {
		onDataChange({ ...data, notes: value || undefined });
	}

	function handleOccupationChange(value: string) {
		onDataChange({ ...data, occupation: value || undefined });
	}

	function handleAgeChange(value: string) {
		ageValue = value;
		const trimmed = value.trim();

		// Clear all age fields first
		const newData: Partial<RelationshipFields> = {
			...data,
			birthDate: undefined,
			birthYear: undefined,
			ageAsOf: undefined
		};

		if (ageMode === 'birthday' && trimmed) {
			newData.birthDate = trimmed;
		} else if (ageMode === 'year' && trimmed) {
			const year = parseInt(trimmed, 10);
			if (!isNaN(year) && year >= 1900 && year <= new Date().getFullYear()) {
				newData.birthYear = year;
			}
		} else if (ageMode === 'age' && trimmed) {
			const age = parseInt(trimmed, 10);
			if (!isNaN(age) && age >= 0) {
				newData.ageAsOf = {
					age,
					asOfDate: new Date().toISOString().split('T')[0]
				};
			}
		}

		onDataChange(newData);
	}

	function handleAgeModeChange(mode: AgeMode) {
		ageMode = mode;
		ageValue = '';
		// Clear age data when mode changes
		onDataChange({
			...data,
			birthDate: undefined,
			birthYear: undefined,
			ageAsOf: undefined
		});
	}

	const availableToAdd = $derived(
		AVAILABLE_FIELDS.filter((f) => !visibleFields.has(f.type))
	);

	// Custom field functions
	function startAddCustomField() {
		newCustomFieldLabel = '';
		showNewCustomField = true;
	}

	function cancelAddCustomField() {
		showNewCustomField = false;
		newCustomFieldLabel = '';
	}

	function confirmAddCustomField() {
		const label = newCustomFieldLabel.trim();
		if (!label) return;

		const newField: CustomField = { label, value: '' };
		const existingFields = data.customFields ?? [];
		onDataChange({ ...data, customFields: [...existingFields, newField] });

		showNewCustomField = false;
		newCustomFieldLabel = '';
	}

	function updateCustomField(index: number, value: string) {
		const fields = [...(data.customFields ?? [])];
		fields[index] = { ...fields[index], value };
		onDataChange({ ...data, customFields: fields });
	}

	function removeCustomField(index: number) {
		const fields = (data.customFields ?? []).filter((_, i) => i !== index);
		onDataChange({ ...data, customFields: fields.length > 0 ? fields : undefined });
	}

	const inputClass =
		'mt-1 block w-full rounded-lg border border-stone-200 px-3 py-2 text-sm font-normal text-stone-800 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400';
</script>

<!-- Name (always shown) -->
<div class="mt-4">
	<label class="block text-sm font-medium text-stone-600">
		Name
		<input
			type="text"
			value={name}
			oninput={(e) => onNameChange(e.currentTarget.value)}
			class={inputClass}
			placeholder="Name"
		/>
	</label>
</div>

<!-- Dynamic fields -->
{#if visibleFields.has('age')}
	<div class="mt-4">
		<div class="flex items-center justify-between">
			<span class="block text-sm font-medium text-stone-600">Age</span>
			<button
				type="button"
				onclick={() => removeField('age')}
				class="text-xs text-stone-400 hover:text-red-500"
			>
				Remove
			</button>
		</div>
		<div class="mt-1 flex gap-2">
			<select
				value={ageMode}
				onchange={(e) => handleAgeModeChange(e.currentTarget.value as AgeMode)}
				aria-label="Age type"
				class="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
			>
				<option value="age">Age</option>
				<option value="year">Birth year</option>
				<option value="birthday">Birthday</option>
			</select>
			{#if ageMode === 'age'}
				<input
					type="number"
					value={ageValue}
					oninput={(e) => handleAgeChange(e.currentTarget.value)}
					placeholder="e.g. 7"
					min="0"
					max="120"
					class="flex-1 rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
				/>
			{:else if ageMode === 'year'}
				<input
					type="number"
					value={ageValue}
					oninput={(e) => handleAgeChange(e.currentTarget.value)}
					placeholder="e.g. 2017"
					min="1900"
					max={new Date().getFullYear()}
					class="flex-1 rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
				/>
			{:else}
				<input
					type="date"
					value={ageValue}
					oninput={(e) => handleAgeChange(e.currentTarget.value)}
					max={new Date().toISOString().split('T')[0]}
					class="flex-1 rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
				/>
			{/if}
		</div>
	</div>
{/if}

{#if visibleFields.has('occupation')}
	<div class="mt-4">
		<div class="flex items-center justify-between">
			<span class="block text-sm font-medium text-stone-600">Occupation</span>
			<button
				type="button"
				onclick={() => removeField('occupation')}
				class="text-xs text-stone-400 hover:text-red-500"
			>
				Remove
			</button>
		</div>
		<input
			type="text"
			value={data.occupation ?? ''}
			oninput={(e) => handleOccupationChange(e.currentTarget.value)}
			class={inputClass}
			placeholder="Job, school, activities..."
		/>
	</div>
{/if}

{#if visibleFields.has('notes')}
	<div class="mt-4">
		<div class="flex items-center justify-between">
			<span class="block text-sm font-medium text-stone-600">Notes</span>
			<button
				type="button"
				onclick={() => removeField('notes')}
				class="text-xs text-stone-400 hover:text-red-500"
			>
				Remove
			</button>
		</div>
		<textarea
			value={data.notes ?? ''}
			oninput={(e) => handleNotesChange(e.currentTarget.value)}
			class="{inputClass} mt-1 resize-none"
			placeholder="Notes about this person..."
			rows="3"
		></textarea>
	</div>
{/if}

<!-- Custom fields -->
{#if data.customFields && data.customFields.length > 0}
	{#each data.customFields as field, index (index)}
		<div class="mt-4">
			<div class="flex items-center justify-between">
				<span class="block text-sm font-medium text-stone-600">{field.label}</span>
				<button
					type="button"
					onclick={() => removeCustomField(index)}
					class="text-xs text-stone-400 hover:text-red-500"
				>
					Remove
				</button>
			</div>
			<input
				type="text"
				value={field.value}
				oninput={(e) => updateCustomField(index, e.currentTarget.value)}
				class={inputClass}
				placeholder="Enter {field.label.toLowerCase()}..."
			/>
		</div>
	{/each}
{/if}

<!-- Add new custom field input -->
{#if showNewCustomField}
	<div class="mt-4 rounded-lg border border-dashed border-amber-300 bg-amber-50 p-3">
		<label class="block text-sm font-medium text-stone-600">
			Field name
			<input
				type="text"
				bind:value={newCustomFieldLabel}
				class="{inputClass} bg-white"
				placeholder="e.g. School, Favorite food, Gift ideas..."
			/>
		</label>
		<div class="mt-3 flex gap-2">
			<button
				type="button"
				onclick={cancelAddCustomField}
				class="flex-1 rounded-lg border border-stone-200 py-1.5 text-xs font-medium text-stone-600 hover:bg-white"
			>
				Cancel
			</button>
			<button
				type="button"
				onclick={confirmAddCustomField}
				disabled={!newCustomFieldLabel.trim()}
				class="flex-1 rounded-lg bg-amber-500 py-1.5 text-xs font-medium text-white hover:bg-amber-600 disabled:opacity-50"
			>
				Add field
			</button>
		</div>
	</div>
{/if}

<!-- Add field buttons -->
<div class="mt-4">
	<div class="flex flex-wrap gap-2">
		{#each availableToAdd as field (field.type)}
			<button
				type="button"
				onclick={() => addField(field.type)}
				class="inline-flex items-center gap-1 rounded-full border border-dashed border-stone-300 px-2.5 py-1 text-xs text-stone-400 transition-colors hover:border-stone-400 hover:text-stone-500"
			>
				<svg class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
				</svg>
				<span>{field.label}</span>
			</button>
		{/each}
		{#if !showNewCustomField}
			<button
				type="button"
				onclick={startAddCustomField}
				class="inline-flex items-center gap-1 rounded-full border border-dashed border-stone-300 px-2.5 py-1 text-xs text-stone-400 transition-colors hover:border-stone-400 hover:text-stone-500"
			>
				<svg class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
				</svg>
				<span>Custom...</span>
			</button>
		{/if}
	</div>
</div>
