<script lang="ts">
	import { storage, getStorageInfo } from '$lib/persistence';
	import { contactsStore } from '$lib/stores/contacts.svelte';
	import { tagsStore } from '$lib/stores/tags.svelte';
	import { Capacitor } from '@capacitor/core';
	import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';

	let storageInfo = $state(getStorageInfo());
	let importStatus = $state<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
	let showClearConfirm = $state(false);
	let isExporting = $state(false);
	let fileInput: HTMLInputElement;

	function updateInfo() {
		storageInfo = getStorageInfo();
	}

	async function handleExport() {
		if (isExporting) {
			importStatus = { type: 'error', message: 'Export already in progress' };
			return;
		}

		isExporting = true;
		importStatus = { type: 'info', message: 'Preparing backup...' };

		try {
			const data = storage.exportData();
			const filename = `rollo-backup-${new Date().toISOString().split('T')[0]}.json`;
			const dataSize = (data.length / 1024).toFixed(1);

			console.log('[Export] Platform:', Capacitor.getPlatform());
			console.log('[Export] isNative:', Capacitor.isNativePlatform());
			console.log('[Export] Data size:', dataSize, 'KB');

			// On native, save to Downloads folder
			if (Capacitor.isNativePlatform()) {
				importStatus = { type: 'info', message: `Saving ${dataSize}KB...` };
				console.log('[Export] Saving to Downloads...');

				await Filesystem.writeFile({
					path: `Download/${filename}`,
					data: data,
					directory: Directory.ExternalStorage,
					encoding: Encoding.UTF8
				});

				console.log('[Export] Saved to Downloads');
				importStatus = { type: 'success', message: `Saved to Downloads/${filename}` };
				setTimeout(() => { importStatus = null; }, 5000);
				return;
			}

			// On web, use download link
			console.log('[Export] Using web download');
			const blob = new Blob([data], { type: 'application/json' });
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = filename;
			document.body.appendChild(a);
			a.click();
			document.body.removeChild(a);
			URL.revokeObjectURL(url);
			importStatus = { type: 'success', message: 'Backup downloaded' };
			setTimeout(() => { importStatus = null; }, 3000);
		} catch (e) {
			console.error('[Export] Error:', e);
			const msg = (e as Error).message || String(e);
			// User cancelled share - not an error
			if (msg.includes('cancel') || msg.includes('dismiss')) {
				importStatus = null;
				return;
			}
			importStatus = { type: 'error', message: `Export failed: ${msg}` };
			setTimeout(() => { importStatus = null; }, 5000);
		} finally {
			isExporting = false;
		}
	}

	function handleImportClick() {
		fileInput.click();
	}

	async function handleFileSelect(e: Event) {
		const input = e.target as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;

		try {
			const text = await file.text();
			const result = storage.importData(text);
			if (result.success) {
				// Reload stores with imported data
				const data = storage.load();
				contactsStore.loadSampleData(data.contacts);
				tagsStore.init(); // Reload tags
				importStatus = { type: 'success', message: result.message };
				updateInfo();
			} else {
				importStatus = { type: 'error', message: result.message };
			}
		} catch {
			importStatus = { type: 'error', message: 'Failed to read file' };
		}

		// Reset file input
		input.value = '';

		// Clear status after 3 seconds
		setTimeout(() => {
			importStatus = null;
		}, 3000);
	}

	function handleClear() {
		contactsStore.clear();
		showClearConfirm = false;
		updateInfo();
		importStatus = { type: 'success', message: 'All data cleared' };
		setTimeout(() => {
			importStatus = null;
		}, 3000);
	}
</script>

<div class="flex-1 overflow-y-auto bg-amber-50 p-4">
	<!-- Data Info -->
	<section class="mb-4 rounded-xl bg-white p-4 shadow-sm">
		<h2 class="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-500">Data Info</h2>
		<div class="space-y-2 text-sm">
			<div class="flex justify-between">
				<span class="text-stone-600">Contacts</span>
				<span class="font-medium text-stone-800">{contactsStore.all.length}</span>
			</div>
			<div class="flex justify-between">
				<span class="text-stone-600">Schema Version</span>
				<span class="font-medium text-stone-800">v{storageInfo.schemaVersion}</span>
			</div>
		</div>
	</section>

	<!-- Backup & Restore -->
	<section class="mb-4 rounded-xl bg-white p-4 shadow-sm">
		<h2 class="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-500">
			Backup & Restore
		</h2>

		{#if importStatus}
			<div
				class="mb-4 rounded-lg p-3 text-sm {importStatus.type === 'success'
					? 'bg-green-50 text-green-800'
					: importStatus.type === 'info'
						? 'bg-blue-50 text-blue-800'
						: 'bg-red-50 text-red-800'}"
			>
				{importStatus.message}
			</div>
		{/if}

		<div class="space-y-3">
			<button
				type="button"
				onclick={handleExport}
				disabled={isExporting}
				class="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-3 font-medium text-white transition-colors hover:bg-amber-600 disabled:opacity-50"
			>
				<svg
					class="h-5 w-5"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					viewBox="0 0 24 24"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
					/>
				</svg>
				Export Backup
			</button>

			<button
				type="button"
				onclick={handleImportClick}
				class="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-stone-200 bg-white px-4 py-3 font-medium text-stone-700 transition-colors hover:border-stone-300 hover:bg-stone-50"
			>
				<svg
					class="h-5 w-5"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					viewBox="0 0 24 24"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
					/>
				</svg>
				Import Backup
			</button>

			<input
				bind:this={fileInput}
				type="file"
				accept=".json"
				class="hidden"
				onchange={handleFileSelect}
			/>

			<p class="text-center text-xs text-stone-400">Backups include all contacts and history</p>
		</div>
	</section>

	<!-- Danger Zone -->
	<section class="rounded-xl bg-white p-4 shadow-sm">
		<h2 class="mb-3 text-sm font-semibold uppercase tracking-wide text-red-500">Danger Zone</h2>

		{#if showClearConfirm}
			<div class="rounded-lg bg-red-50 p-4">
				<p class="mb-3 text-sm text-red-800">
					This will permanently delete all {contactsStore.all.length} contacts. This cannot be undone.
				</p>
				<div class="flex gap-2">
					<button
						type="button"
						onclick={handleClear}
						class="flex-1 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
					>
						Yes, Delete All
					</button>
					<button
						type="button"
						onclick={() => (showClearConfirm = false)}
						class="flex-1 rounded-lg bg-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-300"
					>
						Cancel
					</button>
				</div>
			</div>
		{:else}
			<button
				type="button"
				onclick={() => (showClearConfirm = true)}
				class="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-red-200 bg-white px-4 py-3 font-medium text-red-600 transition-colors hover:border-red-300 hover:bg-red-50"
			>
				<svg
					class="h-5 w-5"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					viewBox="0 0 24 24"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
					/>
				</svg>
				Clear All Data
			</button>
		{/if}
	</section>
</div>
