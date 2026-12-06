import { render_effect, effect_root } from '../internal/client/reactivity/effects.js';
import { flushSync } from '../index-client.js';
import { assert, test } from 'vitest';
import { SvelteURLSearchParams } from './url-search-params';
import { SvelteURL } from './url.js';

test('new URLSearchParams', () => {
	const params = new SvelteURLSearchParams('a=b');
	const log: any = [];

	const cleanup = effect_root(() => {
		render_effect(() => {
			log.push(params.toString());
		});
	});

	flushSync(() => {
		params.set('a', 'c');
	});

	flushSync(() => {
		// nothing should happen here
		params.set('a', 'c');
	});

	assert.deepEqual(log, ['a=b', 'a=c']);

	cleanup();
});

test('URLSearchParams.set', () => {
	const params = new SvelteURLSearchParams();
	const log: any = [];

	const cleanup = effect_root(() => {
		render_effect(() => {
			log.push(params.toString());
		});
	});

	flushSync(() => {
		params.set('a', 'b');
	});

	flushSync(() => {
		params.set('a', 'c');
	});

	flushSync(() => {
		// nothing should happen here
		params.set('a', 'c');
	});

	assert.deepEqual(log, ['', 'a=b', 'a=c']);

	cleanup();
});

test('URLSearchParams.set updates when duplicate values collapse to the same joined string', () => {
	const params = new SvelteURLSearchParams('a=ab&a=c');
	const log: any = [];

	const cleanup = effect_root(() => {
		render_effect(() => {
			log.push(params.toString());
		});
	});

	flushSync(() => {
		params.set('a', 'abc');
	});

	assert.deepEqual(log, ['a=ab&a=c', 'a=abc']);

	cleanup();
});

test('URLSearchParams.set updates when duplicate values collapse to the same comma-joined string', () => {
	const params = new SvelteURLSearchParams('a=a&a=b');
	const log: any = [];

	const cleanup = effect_root(() => {
		render_effect(() => {
			log.push(params.toString());
		});
	});

	flushSync(() => {
		params.set('a', 'a,b');
	});

	assert.deepEqual(log, ['a=a&a=b', 'a=a%2Cb']);

	cleanup();
});

test('URLSearchParams.append', () => {
	const params = new SvelteURLSearchParams();
	const log: any = [];

	const cleanup = effect_root(() => {
		render_effect(() => {
			log.push(params.toString());
		});
	});

	flushSync(() => {
		params.append('a', 'b');
	});

	flushSync(() => {
		// nothing should happen here
		params.set('a', 'b');
	});

	flushSync(() => {
		params.append('a', 'c');
	});

	assert.deepEqual(log, ['', 'a=b', 'a=b&a=c']);

	cleanup();
});

test('URLSearchParams.delete', () => {
	const params = new SvelteURLSearchParams('a=b&c=d');
	const log: any = [];

	const cleanup = effect_root(() => {
		render_effect(() => {
			log.push(params.toString());
		});
	});

	flushSync(() => {
		params.delete('a');
	});

	flushSync(() => {
		// nothing should happen here
		params.delete('a');
	});

	flushSync(() => {
		params.set('a', 'b');
	});

	assert.deepEqual(log, ['a=b&c=d', 'c=d', 'c=d&a=b']);

	cleanup();
});

test('URLSearchParams.get', () => {
	const params = new SvelteURLSearchParams('a=b&c=d');
	const log: any = [];

	const cleanup = effect_root(() => {
		render_effect(() => {
			log.push(params.get('a'));
		});
		render_effect(() => {
			log.push(params.get('c'));
		});
		render_effect(() => {
			log.push(params.get('e'));
		});
	});

	flushSync(() => {
		params.set('a', 'b');
	});

	flushSync(() => {
		params.set('a', 'new-b');
	});

	flushSync(() => {
		params.delete('a');
	});

	assert.deepEqual(log, ['b', 'd', null, 'new-b', 'd', null, null, 'd', null]);

	cleanup();
});

test('URLSearchParams.getAll', () => {
	const params = new SvelteURLSearchParams('a=b&c=d');
	const log: any = [];

	const cleanup = effect_root(() => {
		render_effect(() => {
			log.push(params.getAll('a'));
		});
		render_effect(() => {
			log.push(params.getAll('q'));
		});
	});

	flushSync(() => {
		params.append('a', 'b1');
	});

	flushSync(() => {
		params.append('q', 'z');
	});

	assert.deepEqual(log, [
		// initial
		['b'],
		[],
		// first flush
		['b', 'b1'],
		[],
		// second flush
		['b', 'b1'],
		['z']
	]);

	cleanup();
});

test('URLSearchParams.toString', () => {
	const params = new SvelteURLSearchParams();
	const log: any = [];

	const cleanup = effect_root(() => {
		render_effect(() => {
			log.push(params.toString());
		});
	});

	flushSync(() => {
		params.set('a', 'b');
	});

	flushSync(() => {
		params.append('a', 'c');
	});

	assert.deepEqual(log, ['', 'a=b', 'a=b&a=c']);

	cleanup();
});

test('SvelteURLSearchParams instanceof URLSearchParams', () => {
	assert.ok(new SvelteURLSearchParams() instanceof URLSearchParams);
});

test('params.forEach is reactive', () => {
	const params = new SvelteURLSearchParams('foo=1');
	const log: any = [];

	const cleanup = effect_root(() => {
		render_effect(() => {
			const entries: string[] = [];
			params.forEach((value, key) => entries.push(`${key}=${value}`));
			log.push(entries.join('&'));
		});
	});

	flushSync(() => {
		params.set('foo', '2');
	});

	assert.deepEqual(log, ['foo=1', 'foo=2']);

	cleanup();
});

test('a failed sync to the URL does not permanently stop later syncs', () => {
	class ExplodingURL extends SvelteURL {
		static should_throw = true;

		get search() {
			return super.search;
		}

		set search(value) {
			if (ExplodingURL.should_throw) {
				throw new Error('boom');
			}
			super.search = value;
		}
	}

	const url = new ExplodingURL('https://svelte.dev/?q=1');

	assert.throws(() => url.searchParams.append('x', 'y'), /boom/);

	// the local mutation still happened, but the owning URL write was refused
	assert.equal(url.searchParams.get('x'), 'y');
	assert.equal(url.search, '?q=1');

	ExplodingURL.should_throw = false;

	// once writes succeed again, the params and the URL stay in sync
	url.searchParams.set('q', '9');
	assert.equal(url.searchParams.get('q'), '9');
	assert.equal(url.search, '?q=9&x=y');
});

test('a throw while REPLACE rebuilds params resets the updating flag', () => {
	const url = new SvelteURL('https://svelte.dev/?q=1');
	const params = url.searchParams;

	// force the next native append used by REPLACE's rebuild to throw, after
	// `#updating` has already been set to true
	const original_append = URLSearchParams.prototype.append;
	let should_throw = true;
	URLSearchParams.prototype.append = function (...args) {
		if (should_throw) {
			should_throw = false;
			throw new Error('boom');
		}
		return original_append.apply(this, args);
	};

	try {
		assert.throws(() => {
			url.search = '?q=different';
		}, /boom/);
	} finally {
		URLSearchParams.prototype.append = original_append;
	}

	// the flag must have been reset, so subsequent changes sync again
	url.search = '?q=3';
	assert.equal(url.search, '?q=3');
	assert.equal(params.get('q'), '3');
});
