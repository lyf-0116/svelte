<script lang="ts">
	let text = $state('mount-text');
	let timeout = $state<number | null>(30);
</script>

<form>
	<input name="text" defaultValue="mount-text" bind:value={text} />
	<input type="range" name="timeout-range" min="0" max="120" defaultValue={30} bind:value={timeout} />
	<input type="number" name="timeout" min="0" max="120" defaultValue={30} bind:value={timeout} />
</form>

<output>{JSON.stringify({ text, timeout })}</output>
