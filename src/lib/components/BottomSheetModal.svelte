<script lang="ts">
	interface Props {
		open: boolean;
		onClose: () => void;
		centered?: boolean;
		fullHeight?: boolean;
		closeOnBackdropClick?: boolean;
		children: import('svelte').Snippet;
	}

	let { open, onClose, centered = false, fullHeight = false, closeOnBackdropClick = true, children }: Props = $props();

	$effect(() => {
		if (!open) return;

		function handleKeydown(e: KeyboardEvent) {
			if (e.key === 'Escape') {
				onClose();
			}
		}

		document.addEventListener('keydown', handleKeydown);
		return () => document.removeEventListener('keydown', handleKeydown);
	});
</script>

{#if open}
	<!-- Backdrop -->
	{#if closeOnBackdropClick}
		<button
			type="button"
			class="fixed inset-0 z-50 bg-black/40"
			onclick={onClose}
			aria-label="Close modal"
		></button>
	{:else}
		<div class="fixed inset-0 z-50 bg-black/40"></div>
	{/if}

	<!-- Modal content -->
	{#if centered}
		<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
			<div class="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
				{@render children()}
			</div>
		</div>
	{:else if fullHeight}
		<div class="fixed inset-x-0 bottom-0 top-0 z-50 flex flex-col p-4 pt-12 sm:left-1/2 sm:max-w-md sm:-translate-x-1/2">
			<div class="flex min-h-0 flex-1 flex-col rounded-2xl bg-white p-6 shadow-xl">
				{@render children()}
			</div>
		</div>
	{:else}
		<div class="fixed inset-x-0 bottom-0 z-50 p-4 sm:left-1/2 sm:max-w-sm sm:-translate-x-1/2">
			<div class="rounded-2xl bg-white p-6 shadow-xl">
				{@render children()}
			</div>
		</div>
	{/if}
{/if}
