<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import { onMount } from 'svelte';

	let { children } = $props();

	onMount(() => {
		// Handle mobile keyboard covering inputs
		// When an input is focused, scroll it into view after keyboard appears
		function handleFocusIn(e: FocusEvent) {
			const target = e.target;
			if (
				target instanceof HTMLInputElement ||
				target instanceof HTMLTextAreaElement ||
				(target instanceof HTMLElement && target.isContentEditable)
			) {
				// Small delay to let keyboard animate in
				setTimeout(() => {
					target.scrollIntoView({ behavior: 'smooth', block: 'center' });
				}, 300);
			}
		}

		document.addEventListener('focusin', handleFocusIn);
		return () => document.removeEventListener('focusin', handleFocusIn);
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<link
		href="https://fonts.googleapis.com/css2?family=Source+Serif+4:wght@600;700&family=Inter:wght@400;500;600;700&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

<div class="app">
	{@render children()}
</div>

<style>
	.app {
		font-family: 'Inter', sans-serif;
	}
</style>
