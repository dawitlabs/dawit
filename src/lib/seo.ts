/** Escapes `<` so a value can never close the `<script>` tag that carries the payload. */
export function jsonLd(data: Record<string, unknown>): string {
	return JSON.stringify(data).replace(/</g, '\\u003c');
}

/**
 * Escapes text for an XML text node or attribute. `&` goes first: reverse the order and a literal
 * `<` becomes `&amp;lt;`, which renders as the characters rather than as markup.
 */
export function escapeXml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}
