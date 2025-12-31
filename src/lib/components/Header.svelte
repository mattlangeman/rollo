<script lang="ts">
	interface Props {
		onaddclick?: () => void;
		onsearchclick?: () => void;
	}

	let { onaddclick, onsearchclick }: Props = $props();
</script>

<header class="safe-top flex items-center justify-between bg-amber-50 px-5 py-3">
	<h1 class="logo text-3xl text-stone-800">Rollo</h1>
	<div class="flex items-center gap-2">
		<button
			type="button"
			class="flex h-9 w-9 items-center justify-center rounded-full bg-stone-100 text-stone-500 transition-colors hover:bg-stone-200 hover:text-stone-700"
			onclick={onsearchclick}
			aria-label="Search contacts"
		>
			<svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
				/>
			</svg>
		</button>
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
	</div>
</header>

<style>
	.logo {
		font-family: 'Twinkle Star', cursive;
	}

	.safe-top {
		padding-top: calc(env(safe-area-inset-top, 0px) + 0.5rem);
	}
</style>
