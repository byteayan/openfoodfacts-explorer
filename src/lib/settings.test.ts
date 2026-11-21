import { get } from 'svelte/store';
import { beforeEach, describe, expect, it } from 'vitest';
import {
	isExternalSourceEnabled,
	preferences,
	runPreferencesMigrations,
	setExternalSourceEnabled
} from './settings';

const defaults = structuredClone(get(preferences));

describe('external source preferences', () => {
	beforeEach(() => {
		preferences.set(structuredClone(defaults));
	});

	it('adds an empty list of enabled sources when migrating from version 8', () => {
		const version8 = { ...get(preferences), version: 8, country: 'fr' };
		delete (version8 as { externalSources?: unknown }).externalSources;
		preferences.set(version8);

		runPreferencesMigrations();

		const migrated = get(preferences);
		expect(migrated.version).toBe(9);
		expect(migrated.externalSources).toEqual({ enabled: {} });
		expect(migrated.country).toBe('fr');
	});

	it('keeps the sources a user already turned on', () => {
		preferences.set({ ...get(preferences), externalSources: { enabled: { source: true } } });

		runPreferencesMigrations();

		expect(isExternalSourceEnabled(get(preferences), 'source')).toBe(true);
	});

	it('keeps sources off until the user turns them on', () => {
		expect(isExternalSourceEnabled(get(preferences), 'source')).toBe(false);

		setExternalSourceEnabled('source', true);
		setExternalSourceEnabled('other', true);
		setExternalSourceEnabled('other', false);

		expect(isExternalSourceEnabled(get(preferences), 'source')).toBe(true);
		expect(isExternalSourceEnabled(get(preferences), 'other')).toBe(false);
	});
});
