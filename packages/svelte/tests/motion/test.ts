// @vitest-environment jsdom
import '../helpers.js'; // for the matchMedia polyfill
import { describe, it, assert } from 'vitest';
import { get } from 'svelte/store';
import { Spring, spring, tweened, Tween } from 'svelte/motion';
import { raf } from '../animation-helpers.js';

describe('motion', () => {
	describe('spring', () => {
		it('handles initially undefined values', () => {
			const size = spring();

			size.set(100);
			assert.equal(get(size), 100);
		});

		it('aborts a superseded set and starts from the current value', async () => {
			raf.reset();
			const size = spring(0);
			const first = size.set(100);

			raf.tick(1);
			const current = get(size);
			assert.isAbove(current, 0);
			assert.isBelow(current, 100);

			const second = size.set(20);
			assert.equal(get(size), current);

			let error: any;
			await first.catch((e) => (error = e));
			assert.equal(error.name, 'AbortError');

			raf.tick(2);
			assert.isAbove(get(size), current);

			for (let time = 3; time < 1000; time += 16) {
				raf.tick(time);
			}
			await second;
		});
	});

	describe('Spring', () => {
		it('aborts a superseded set and starts from the current value', async () => {
			raf.reset();
			const size = new Spring(0);
			const first = size.set(100);

			raf.tick(1);
			const current = size.current;
			assert.isAbove(current, 0);
			assert.isBelow(current, 100);

			const second = size.set(20);
			assert.equal(size.current, current);

			let error: any;
			await first.catch((e) => (error = e));
			assert.equal(error.name, 'AbortError');

			raf.tick(2);
			assert.isAbove(size.current, current);

			for (let time = 3; time < 1000; time += 16) {
				raf.tick(time);
			}
			await second;
		});
	});

	describe('tweened', () => {
		it('handles initially undefined values', () => {
			const size = tweened();

			size.set(100);
			assert.equal(get(size), 100);
		});

		it('sets immediately when duration is 0', () => {
			const size = tweened(0);

			size.set(100, { duration: 0 });
			assert.equal(get(size), 100);
		});

		it('updates correctly when initialized with a `null`-ish value', () => {
			const size = tweened(undefined as unknown as number, { duration: 0 });

			size.set(10);
			assert.equal(get(size), 10);

			size.update((v) => v + 10);
			assert.equal(get(size), 20);
		});

		it('updates non-numeric values immediately', () => {
			raf.reset();
			const boolean = tweened(false);

			boolean.set(true, { duration: 100 });

			raf.tick(1);
			assert.equal(get(boolean), true);
		});

		it('aborts a superseded set and starts from the current value', async () => {
			raf.reset();
			const size = tweened(0);
			const first = size.set(100, { duration: 100 });

			raf.tick(50);
			assert.equal(get(size), 50);

			const second = size.set(20, { duration: 100 });
			assert.equal(get(size), 50);

			let error: any;
			await first.catch((e) => (error = e));
			assert.equal(error.name, 'AbortError');

			raf.tick(100);
			assert.equal(get(size), 35);

			raf.tick(200);
			await second;
			assert.equal(get(size), 20);
		});
	});

	describe('Tween', () => {
		it('sets immediately when duration is 0', () => {
			const size = new Tween(0);

			size.set(100, { duration: 0 });
			assert.equal(size.current, 100);
		});

		it('updates non-numeric values immediately', () => {
			raf.reset();
			const boolean = new Tween(false);

			boolean.set(true, { duration: 100 });

			raf.tick(1);
			assert.equal(boolean.current, true);
		});

		it('aborts a superseded set and starts from the current value', async () => {
			raf.reset();
			const size = new Tween(0);
			const first = size.set(100, { duration: 100 });

			raf.tick(50);
			assert.equal(size.current, 50);

			const second = size.set(20, { duration: 100 });
			assert.equal(size.current, 50);

			let error: any;
			await first.catch((e) => (error = e));
			assert.equal(error.name, 'AbortError');

			raf.tick(100);
			assert.equal(size.current, 35);

			raf.tick(200);
			await second;
			assert.equal(size.current, 20);
		});
	});

	it('updates correctly when initialized with a `null`-ish value', () => {
		const size = new Tween(undefined as unknown as number, { duration: 0 });

		size.set(10);
		assert.equal(size.current, 10);
	});
});
