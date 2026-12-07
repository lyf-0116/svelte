import { flushSync } from 'svelte';
import { test } from '../../test';

export default test({
	mode: ['client'],

	test({ assert, target }) {
		const form = /** @type {HTMLFormElement} */ (target.querySelector('form'));
		const text = /** @type {HTMLInputElement} */ (target.querySelector('input[name="text"]'));
		const range = /** @type {HTMLInputElement} */ (target.querySelector('input[type="range"]'));
		const number = /** @type {HTMLInputElement} */ (target.querySelector('input[type="number"]'));
		const model = /** @type {HTMLOutputElement} */ (target.querySelector('output'));

		text.value = 'changed-text';
		text.dispatchEvent(new InputEvent('input', { bubbles: true }));

		range.value = '88';
		range.dispatchEvent(new InputEvent('input', { bubbles: true }));

		flushSync();
		assert.htmlEqual(model.innerHTML, JSON.stringify({ text: 'changed-text', timeout: 88 }));

		form.reset();
		flushSync();

		assert.equal(text.value, 'mount-text');
		assert.equal(range.value, '30');
		assert.equal(number.value, '30');
		assert.htmlEqual(model.innerHTML, JSON.stringify({ text: 'mount-text', timeout: 30 }));
	}
});
