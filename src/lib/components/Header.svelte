<script lang="ts">
	interface Props {
		onaddclick?: () => void;
	}

	let { onaddclick }: Props = $props();
</script>

<header class="flex items-center justify-between bg-white px-5 py-3">
	<h1 class="font-serif text-2xl font-bold text-stone-800">Rollo</h1>
	<button
		type="button"
		class="flex h-9 w-9 items-center justify-center rounded-full bg-stone-100 text-stone-500 transition-colors hover:bg-stone-200 hover:text-stone-700"
		onclick={onaddclick}
		aria-label="Add contact"
	>
		<svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
			<path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
		</svg>
	</button>
</header>

<style>
	h1 {
		font-family: 'Source Serif 4', Georgia, serif;
	}
</style>
