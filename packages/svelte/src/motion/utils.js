/**
 * @param {any} obj
 * @returns {obj is Date}
 */
export function is_date(obj) {
	return Object.prototype.toString.call(obj) === '[object Date]';
}

/**
 * @returns {DOMException}
 */
export function create_abort_error() {
	return new DOMException('Transition was skipped', 'AbortError');
}
