<script lang="ts">
	import { onMount } from 'svelte';
	import * as d3 from 'd3';
	import type { Contact } from '$lib/types/contact';
	import { daysUntilDue } from '$lib/utils/urgency';

	interface Props {
		contacts: Contact[];
		oncontactclick?: (contact: Contact) => void;
		onrefresh?: () => void;
	}

	let { contacts, oncontactclick, onrefresh }: Props = $props();

	let containerEl: HTMLDivElement;
	let nodes = $state<{ contact: Contact; x: number; y: number }[]>([]);
	let simulation: d3.Simulation<{ contact: Contact; x: number; y: number; radius: number }, undefined> | null = null;

	const BUBBLE_RADIUS = 34; // Half of 68px

	type NodeData = { contact: Contact; x: number; y: number; radius: number; fx?: number | null; fy?: number | null };
	let nodeDataRef: NodeData[] = [];

	function runSimulation() {
		if (!containerEl || contacts.length === 0) return;

		// Stop any existing simulation
		if (simulation) {
			simulation.stop();
		}

		const width = containerEl.clientWidth;
		const height = containerEl.clientHeight;

		// Create nodes with initial positions
		nodeDataRef = contacts.slice(0, 8).map((contact) => ({
			contact,
			x: width / 2 + (Math.random() - 0.5) * 50,
			y: height / 2 + (Math.random() - 0.5) * 50,
			radius: BUBBLE_RADIUS
		}));

		// Create force simulation
		simulation = d3
			.forceSimulation(nodeDataRef)
			.force('center', d3.forceCenter(width / 2, height / 2))
			.force('charge', d3.forceManyBody().strength(5))
			.force(
				'collision',
				d3.forceCollide<NodeData>().radius((d) => d.radius + 6)
			)
			.force('x', d3.forceX(width / 2).strength(0.05))
			.force('y', d3.forceY(height / 2).strength(0.05))
			.on('tick', () => {
				// Keep nodes within bounds (extra bottom padding for hover text)
				nodeDataRef.forEach((d) => {
					d.x = Math.max(BUBBLE_RADIUS + 4, Math.min(width - BUBBLE_RADIUS - 4, d.x));
					d.y = Math.max(BUBBLE_RADIUS + 4, Math.min(height - BUBBLE_RADIUS - 28, d.y));
				});
				nodes = nodeDataRef.map((d) => ({ contact: d.contact, x: d.x, y: d.y }));
			});

		// Run simulation
		simulation.alpha(1).restart();
	}

	function handleDragStart(e: PointerEvent, index: number) {
		if (!simulation) return;
		e.preventDefault();

		const node = nodeDataRef[index];
		if (!node) return;

		// Fix the node position during drag
		node.fx = node.x;
		node.fy = node.y;

		// Reheat simulation
		simulation.alphaTarget(0.3).restart();

		const onMove = (moveEvent: PointerEvent) => {
			const rect = containerEl.getBoundingClientRect();
			node.fx = Math.max(BUBBLE_RADIUS, Math.min(rect.width - BUBBLE_RADIUS, moveEvent.clientX - rect.left));
			node.fy = Math.max(BUBBLE_RADIUS, Math.min(rect.height - BUBBLE_RADIUS, moveEvent.clientY - rect.top));
		};

		const onEnd = () => {
			// Release the node
			node.fx = null;
			node.fy = null;
			simulation?.alphaTarget(0);

			window.removeEventListener('pointermove', onMove);
			window.removeEventListener('pointerup', onEnd);
		};

		window.addEventListener('pointermove', onMove);
		window.addEventListener('pointerup', onEnd);
	}

	// Run simulation when contacts change
	$effect(() => {
		if (contacts.length > 0 && containerEl) {
			runSimulation();
		}
	});

	onMount(() => {
		return () => {
			if (simulation) {
				simulation.stop();
			}
		};
	});

	function isOverdue(contact: Contact): boolean {
		return (daysUntilDue(contact) ?? 0) < 0;
	}

	function getDaysText(contact: Contact): string {
		const days = daysUntilDue(contact);
		if (days === null) return '';
		if (days < 0) return `${Math.abs(days)}d overdue`;
		if (days === 0) return 'due today';
		return `${days}d`;
	}
</script>

<div class="relative h-56 w-full overflow-hidden" bind:this={containerEl}>
	<!-- Gradient background -->
	<div class="absolute inset-0 bg-gradient-to-b from-amber-50 via-orange-50/80 via-70% to-amber-50/30"></div>

	<!-- Decorative blur circles -->
	<div class="absolute left-6 top-6 h-32 w-32 rounded-full bg-amber-200/40 blur-3xl"></div>
	<div class="absolute bottom-12 right-8 h-28 w-28 rounded-full bg-rose-200/30 blur-2xl"></div>
	<div class="absolute right-4 top-20 h-20 w-20 rounded-full bg-orange-200/30 blur-2xl"></div>

	<!-- Packed bubbles -->
	{#each nodes as node, i}
		<button
			type="button"
			class="bubble group absolute cursor-grab focus:outline-none active:cursor-grabbing hover:z-20"
			style="left: {node.x}px; top: {node.y}px; transform: translate(-50%, -50%); touch-action: none;"
			onpointerdown={(e) => handleDragStart(e, i)}
			onclick={() => oncontactclick?.(node.contact)}
			aria-label="View {node.contact.name}"
		>
			{#if isOverdue(node.contact)}
				<div
					class="urgency-ring absolute rounded-full bg-gradient-to-br from-amber-400 to-orange-400"
					style="width: 76px; height: 76px; top: -4px; left: -4px;"
				></div>
			{/if}

			<div
				class="relative h-[68px] w-[68px] overflow-hidden rounded-full border-[3px] border-white shadow-lg"
			>
				{#if node.contact.photo}
					<img
						src={node.contact.photo}
						alt={node.contact.name}
						class="h-full w-full object-cover"
					/>
				{:else}
					<div
						class="flex h-full w-full items-center justify-center bg-stone-200 text-2xl text-stone-500"
					>
						{node.contact.name.charAt(0).toUpperCase()}
					</div>
				{/if}
			</div>

			<div
				class="pointer-events-none absolute -bottom-6 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100"
			>
				<span
					class="rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-stone-600 shadow-sm"
				>
					{node.contact.name.split(' ')[0]} · {getDaysText(node.contact)}
				</span>
			</div>
		</button>
	{/each}

	<!-- Empty state -->
	{#if contacts.length === 0}
		<div class="absolute inset-0 flex flex-col items-center justify-center">
			<p class="text-stone-400">No contacts to reach out to</p>
			<p class="mt-1 text-sm text-stone-400">Add your first person to get started</p>
		</div>
	{/if}

	<!-- Refresh button -->
	<button
		type="button"
		class="absolute bottom-3 right-3 z-50 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-stone-400 shadow-md backdrop-blur-sm transition-all hover:bg-white hover:text-stone-600"
		onclick={onrefresh}
		aria-label="Refresh contacts"
	>
		<svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
			<path
				stroke-linecap="round"
				stroke-linejoin="round"
				d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
			/>
		</svg>
	</button>
</div>

<style>
	@keyframes gentle-pulse {
		0%,
		100% {
			opacity: 0.7;
			transform: scale(1);
		}
		50% {
			opacity: 1;
			transform: scale(1.05);
		}
	}

	.urgency-ring {
		animation: gentle-pulse 2s ease-in-out infinite;
	}

	.bubble {
		transition: filter 0.2s ease-out;
	}

	.bubble:hover {
		filter: brightness(1.05);
	}
</style>
