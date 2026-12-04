/** Escapes `<` so a value can never close the `<script>` tag that carries the payload. */
export function jsonLd(data: Record<string, unknown>): string {
	return JSON.stringify(data).replace(/</g, '\\u003c');
}
