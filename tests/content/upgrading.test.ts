// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const page = readFileSync(resolve(process.cwd(), 'content/self-hosting/4.upgrading.md'), 'utf8');

function section(heading: string) {
	const match = page.split(/^## /m).find(part => part.startsWith(`${heading}\n`));
	expect(match, `missing section: ${heading}`).toBeDefined();
	return match!;
}

function expectInOrder(text: string, snippets: string[]) {
	let from = 0;

	for (const snippet of snippets) {
		const index = text.indexOf(snippet, from);
		expect(index, `missing or out of order: ${snippet}`).toBeGreaterThanOrEqual(0);
		from = index + snippet.length;
	}
}

describe('upgrading guide', () => {
	it('places the backup steps before the upgrade and the rollback after it', () => {
		const headings = [...page.matchAll(/^## (.+)$/gm)].map(match => match[1]);
		expect(headings).toEqual(['Breaking Changes', 'Before Upgrading', 'Upgrading', 'Rolling Back']);
	});

	it('pauses writes before backing up the database, files, and configuration', () => {
		expectInOrder(section('Before Upgrading'), [
			'docker compose stop directus',
			'docker compose exec -T database pg_dump -U directus -d directus > "$HOME/directus-backups/pre-upgrade.sql"',
			'`./uploads`, `./extensions`',
			'MIGRATIONS_PATH',
			'`SECRET`',
		]);
	});

	it('warns that changing the tag does not reverse migrations', () => {
		expect(section('Upgrading')).toContain('does not reverse these migrations');
	});

	it('restores into a clean database before starting the recorded version', () => {
		expectInOrder(section('Rolling Back'), [
			'docker compose stop directus',
			'createdb -U directus -T template0 directus_restored',
			'psql -v ON_ERROR_STOP=1 -U directus -d directus_restored < "$HOME/directus-backups/pre-upgrade.sql"',
			'`DB_DATABASE`',
			'`./uploads`',
			'`SECRET`',
			'pin the `directus/directus` image to the version you recorded',
			'docker compose up -d',
		]);
	});
});
