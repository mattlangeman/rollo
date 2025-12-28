<script lang="ts">
	interface Props {
		text: string;
		onclick: () => void;
	}

	let { text, onclick }: Props = $props();
</script>

<button
	type="button"
	class="group inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-1 text-sm text-stone-700 transition-colors hover:bg-stone-200"
	{onclick}
>
	<span>{text}</span>
	<!-- Popout arrow -->
	<svg
		class="h-3 w-3 text-stone-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-stone-500"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		viewBox="0 0 24 24"
	>
		<path stroke-linecap="round" stroke-linejoin="round" d="M7 17L17 7M17 7H8M17 7v9" />
	</svg>
</button>
