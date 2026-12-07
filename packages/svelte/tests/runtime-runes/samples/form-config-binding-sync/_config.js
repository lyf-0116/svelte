import { flushSync, tick } from 'svelte';
import { test } from '../../test';

/**
 * @param {HTMLInputElement} input
 * @param {string} value
 */
function set_value(input, value) {
	input.focus();
	input.value = value;
	input.selectionStart = value.length;
	input.selectionEnd = value.length;
	input.dispatchEvent(new InputEvent('input', { bubbles: true }));
}

export default test({
	mode: ['client'],

	async test({ assert, target }) {
		const form = /** @type {HTMLFormElement} */ (target.querySelector('form'));
		const api_key = /** @type {HTMLInputElement} */ (target.querySelector('input[name="api_key"]'));
		const range = /** @type {HTMLInputElement} */ (target.querySelector('input[type="range"]'));
		const number = /** @type {HTMLInputElement} */ (target.querySelector('input[type="number"]'));
		const search = /** @type {HTMLInputElement} */ (target.querySelector('input[name="query"]'));
		const clear_search = /** @type {HTMLButtonElement} */ (
			target.querySelector('form button[type="button"]')
		);
		const submit = /** @type {HTMLButtonElement} */ (target.querySelector('button[type="submit"]'));
		const output = /** @type {HTMLOutputElement} */ (target.querySelector('output'));

		assert.equal(api_key.value, 'sk_lower_123');
		assert.equal(api_key.defaultValue, 'sk_lower_123');
		assert.equal(range.value, '30');
		assert.equal(number.value, '30');
		assert.equal(search.value, 'initial search');

		const typed = ['s', 'k', ' ', 'a', 'b', 'c'];
		let current = 'sk';
		set_value(api_key, current);
		for (const char of typed.slice(2)) {
			current += char === ' ' ? ' ' : char;
			set_value(api_key, current);
		}
		await tick();
		await tick();

		assert.equal(api_key.value, 'SKABC');
		assert.equal(api_key.selectionStart, api_key.value.length);
		assert.equal(api_key.selectionEnd, api_key.value.length);
		assert.htmlEqual(
			output.innerHTML,
			JSON.stringify({
				api_key: 'SKABC',
				timeout: 30,
				query: 'initial search',
				submissions: []
			})
		);

		range.focus();
		for (const value of [31, 42, 57, 88]) {
			range.value = String(value);
			range.dispatchEvent(new InputEvent('input', { bubbles: true }));
			flushSync();
			assert.equal(number.value, String(value), `number follows range at ${value}`);
		}

		clear_search.click();
		flushSync();
		assert.equal(search.value, '');
		assert.htmlEqual(
			output.innerHTML,
			JSON.stringify({ api_key: 'SKABC', timeout: 88, query: '', submissions: [] })
		);

		set_value(search, 'filter');
		flushSync();
		submit.click();
		flushSync();

		assert.htmlEqual(
			output.innerHTML,
			JSON.stringify({
				api_key: 'SKABC',
				timeout: 88,
				query: 'filter',
				submissions: [{ api_key: 'SKABC', timeout: 88, query: 'filter' }]
			})
		);

		form.reset();
		await tick();
		flushSync();

		assert.equal(api_key.defaultValue, 'sk_lower_123');
		assert.equal(range.value, '30');
		assert.equal(number.value, '30');
		assert.equal(search.value, 'initial search');

		const after_reset = JSON.parse(output.innerHTML);
		assert.equal(api_key.value, after_reset.api_key);
		assert.equal(search.value, after_reset.query);
		assert.equal(range.value, String(after_reset.timeout));
		assert.equal(number.value, String(after_reset.timeout));
		assert.htmlEqual(
			output.innerHTML,
			JSON.stringify({
				api_key: 'SK_LOWER_123',
				timeout: 30,
				query: 'initial search',
				submissions: [{ api_key: 'SKABC', timeout: 88, query: 'filter' }]
			})
		);

		submit.click();
		flushSync();
		assert.htmlEqual(
			output.innerHTML,
			JSON.stringify({
				api_key: 'SK_LOWER_123',
				timeout: 30,
				query: 'initial search',
				submissions: [
					{ api_key: 'SKABC', timeout: 88, query: 'filter' },
					{ api_key: 'SK_LOWER_123', timeout: 30, query: 'initial search' }
				]
			})
		);

		set_value(api_key, 'new key');
		await tick();
		await tick();
		assert.equal(api_key.value, 'NEWKEY');
		assert.equal(api_key.selectionStart, api_key.value.length);
	}
});
