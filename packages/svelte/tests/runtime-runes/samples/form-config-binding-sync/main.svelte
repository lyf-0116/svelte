<script lang="ts">
	const initial_key = 'sk_lower_123';
	const initial_timeout = 30;
	const initial_query = 'initial search';

	let api_key = $state(initial_key);
	let timeout = $state<number | null>(initial_timeout);
	let query = $state(initial_query);
	let submissions = $state<Array<{ api_key: string; timeout: number | null; query: string }>>([]);

	function normalize_key(value: string) {
		return value.replace(/\s+/g, '').toUpperCase();
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		submissions.push({ api_key, timeout, query });
	}
</script>

<form onsubmit={submit}>
	<label>
		密钥
		<input
			name="api_key"
			defaultValue={initial_key}
			bind:value={() => api_key, (value) => (api_key = normalize_key(value))}
		/>
	</label>

	<label>
		超时
		<input
			type="range"
			name="timeout-range"
			min="0"
			max="120"
			step="1"
			defaultValue={initial_timeout}
			bind:value={timeout}
		/>
		<input
			type="number"
			name="timeout"
			min="0"
			max="120"
			step="1"
			defaultValue={initial_timeout}
			bind:value={timeout}
		/>
	</label>

	<label>
		搜索
		<input name="query" defaultValue={initial_query} bind:value={query} />
		<button type="button" onclick={() => (query = '')}>清空</button>
	</label>

	<button type="submit">提交</button>
</form>

<output>{JSON.stringify({ api_key, timeout, query, submissions })}</output>
