---
'svelte': patch
---

Route form reset notification microtasks through Svelte's task queue so `flushSync` drains binding reset synchronization immediately after `form.reset()`.
