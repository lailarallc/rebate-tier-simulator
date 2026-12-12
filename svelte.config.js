import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
export default {
	preprocess: vitePreprocess(),
	compilerOptions: {
		// The member table sets explicit table roles on purpose: its 640px stacked layout uses
		// display: block, which strips native table semantics in some browsers.
		warningFilter: (w) => w.code !== 'a11y_no_redundant_roles'
	},
	kit: {
		adapter: adapter(),
		// SvelteKit hashes its own inline boot script into a meta CSP. static/_headers repeats the
		// no-egress directives and adds frame-ancestors, which a meta CSP cannot carry.
		csp: {
			mode: 'hash',
			directives: {
				'default-src': ['self'],
				'script-src': ['self'],
				'style-src': ['self'],
				// Positions on the controls and the cliff map are set as style attributes
				// (DECISIONS D13). Attributes carry no script; scripts stay hash-only.
				'style-src-attr': ['unsafe-inline'],
				'img-src': ['self'],
				'font-src': ['self'],
				'connect-src': ['none'],
				'form-action': ['none'],
				'base-uri': ['none'],
				'object-src': ['none']
			}
		}
	}
};
