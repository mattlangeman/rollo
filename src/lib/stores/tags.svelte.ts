import { browser } from '$app/environment';
import type { Tag, TagColor } from '$lib/types/contact';
import { storage } from '$lib/persistence';

function generateId(): string {
	return crypto.randomUUID();
}

class TagsStore {
	tags = $state<Tag[]>([]);

	#save() {
		const data = storage.load();
		storage.save({ ...data, tags: this.tags });
	}

	init(): void {
		if (browser && this.tags.length === 0) {
			const data = storage.load();
			if (data.tags && data.tags.length > 0) {
				this.tags = data.tags;
			}
		}
	}

	get all(): Tag[] {
		return this.tags;
	}

	getById(id: string): Tag | undefined {
		return this.tags.find((t) => t.id === id);
	}

	getByIds(ids: string[]): Tag[] {
		return ids.map((id) => this.getById(id)).filter((t): t is Tag => t !== undefined);
	}

	create(name: string, color: TagColor): Tag {
		const tag: Tag = {
			id: generateId(),
			name,
			color
		};
		this.tags = [...this.tags, tag];
		this.#save();
		return tag;
	}

	update(id: string, updates: Partial<Omit<Tag, 'id'>>): void {
		this.tags = this.tags.map((t) => (t.id === id ? { ...t, ...updates } : t));
		this.#save();
	}

	delete(id: string): void {
		this.tags = this.tags.filter((t) => t.id !== id);
		this.#save();
		// Note: This doesn't remove the tag from contacts - that should be handled separately
	}
}

export const tagsStore = new TagsStore();
