<script lang="ts">
	import type { Tag } from '$lib/types/contact';
	import { TAG_COLORS } from '$lib/types/contact';

	interface Props {
		tag: Tag;
		size?: 'sm' | 'md';
		onclick?: () => void;
	}

	let { tag, size = 'md', onclick }: Props = $props();

	const colors = $derived(TAG_COLORS[tag.color]);
	const sizeClasses = $derived(
		size === 'sm' ? 'px-1.5 py-0.5 text-xs' : 'px-2 py-0.5 text-sm'
	);
</script>

{#if onclick}
	<button
		type="button"
		class="inline-flex items-center rounded-full font-medium {colors.bg} {colors.text} {sizeClasses}"
		{onclick}
	>
		{tag.name}
	</button>
{:else}
	<span class="inline-flex items-center rounded-full font-medium {colors.bg} {colors.text} {sizeClasses}">
		{tag.name}
	</span>
{/if}
