import { render_effect, effect_root, eager_effect } from '../internal/client/reactivity/effects.js';
import {
	defer_eager_effects,
	flush_deferred_eager_effects
} from '../internal/client/reactivity/sources.js';
import { flushSync } from '../index-client.js';
import { SvelteSet } from './set.js';
import { assert, test } from 'vitest';

test('set.values()', () => {
	const set = new SvelteSet([1, 2, 3, 4, 5]);

	const log: any = [];

	const cleanup = effect_root(() => {
		render_effect(() => {
			log.push(set.size);
		});

		render_effect(() => {
			log.push(set.has(3));
		});

		render_effect(() => {
			log.push(Array.from(set));
		});
	});

	flushSync(() => {
		set.delete(3);
	});

	flushSync(() => {
		set.clear();
	});

	assert.deepEqual(log, [5, true, [1, 2, 3, 4, 5], 4, false, [1, 2, 4, 5], 0, false, []]);

	cleanup();
});

test('set.has(...)', () => {
	const set = new SvelteSet([1, 2, 3]);

	const log: any = [];

	const cleanup = effect_root(() => {
		render_effect(() => {
			log.push('has 1', set.has(1));
		});

		render_effect(() => {
			log.push('has 2', set.has(2));
		});

		render_effect(() => {
			log.push('has 3', set.has(3));
		});
	});

	flushSync(() => {
		set.delete(2);
	});

	flushSync(() => {
		set.add(2);
	});

	assert.deepEqual(log, [
		'has 1',
		true,
		'has 2',
		true,
		'has 3',
		true,
		'has 2',
		false,
		'has 2',
		true
	]);

	cleanup();
});

test('set.delete(...)', () => {
	const set = new SvelteSet([1, 2, 3]);

	assert.equal(set.delete(3), true);
	assert.equal(set.delete(3), false);

	assert.deepEqual(Array.from(set.values()), [1, 2]);
});

test('set.forEach()', () => {
	const set = new SvelteSet([1, 2, 3, 4, 5]);

	const log: any = [];

	const cleanup = effect_root(() => {
		render_effect(() => {
			set.forEach((v) => log.push(v));
		});
	});

	flushSync(() => {
		set.add(6);
	});

	assert.deepEqual(log, [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 6]);

	cleanup();
});

test('not invoking reactivity when value is not in the set after changes', () => {
	const set = new SvelteSet([1, 2]);

	const log: any = [];

	const cleanup = effect_root(() => {
		render_effect(() => {
			log.push('has 1', set.has(1));
		});

		render_effect(() => {
			log.push('has 2', set.has(2));
		});

		render_effect(() => {
			log.push('has 3', set.has(3));
		});
	});

	flushSync(() => {
		set.delete(2);
	});

	flushSync(() => {
		set.add(2);
	});

	assert.deepEqual(log, [
		'has 1',
		true,
		'has 2',
		true,
		'has 3',
		false,
		'has 2',
		false,
		'has 3',
		false,
		'has 2',
		true,
		'has 3',
		false
	]);

	cleanup();
});

test('Set.instanceOf', () => {
	assert.equal(new SvelteSet() instanceof Set, true);
});

test('eager effects reading a value and the whole set fire once per add', () => {
	const set = new SvelteSet(['a']);
	const log: Array<[boolean, number, string[]]> = [];

	const cleanup = effect_root(() => {
		eager_effect(() => {
			log.push([set.has('b'), set.size, [...set.values()]]);
		});
	});

	set.add('b');
	set.add('b');

	assert.deepEqual(log, [
		[false, 1, ['a']],
		[true, 2, ['a', 'b']]
	]);

	cleanup();
});

test('eager effects reading a value and the whole set fire once per delete', () => {
	const set = new SvelteSet(['a', 'b']);
	const log: Array<[boolean, number, string[]]> = [];

	const cleanup = effect_root(() => {
		eager_effect(() => {
			log.push([set.has('a'), set.size, [...set.values()]]);
		});
	});

	set.delete('a');
	set.delete('a');

	assert.deepEqual(log, [
		[true, 2, ['a', 'b']],
		[false, 1, ['b']]
	]);

	cleanup();
});

test('eager effects reading a value and the whole set fire once per clear', () => {
	const set = new SvelteSet(['a', 'b']);
	const log: Array<[boolean, number, string[]]> = [];

	const cleanup = effect_root(() => {
		eager_effect(() => {
			log.push([set.has('a'), set.size, [...set.values()]]);
		});
	});

	set.clear();
	set.clear();

	assert.deepEqual(log, [
		[true, 2, ['a', 'b']],
		[false, 0, []]
	]);

	cleanup();
});

test.each(['add', 'delete', 'clear'] as const)(
	'set.%s() preserves an enclosing eager-effect deferral',
	(method) => {
		const set = new SvelteSet(['a']);
		const log: string[][] = [];

		const cleanup = effect_root(() => {
			eager_effect(() => {
				log.push([...set.values()]);
			});
		});

		defer_eager_effects();

		try {
			if (method === 'add') {
				set.add('b');
			} else if (method === 'delete') {
				set.delete('a');
			} else {
				set.clear();
			}

			assert.deepEqual(log, [['a']]);
		} finally {
			flush_deferred_eager_effects();
			cleanup();
		}

		assert.deepEqual(log, [['a'], method === 'add' ? ['a', 'b'] : method === 'delete' ? [] : []]);
	}
);
