/** A `read` hook over a fixed text, for sources built in memory. */
export const bytes =
	(text: string): (() => Uint8Array) =>
	() =>
		new TextEncoder().encode(text);
