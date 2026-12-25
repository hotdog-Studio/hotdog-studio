// What more than one schema says.
import { z } from 'astro/zod';

/**
 * The message for a link that is not http or https. The link fields use `z.httpUrl()` because
 * `z.url()` also accepts `javascript:` and `mailto:`.
 */
export const WEB_URL_ERROR = 'Must be a web link starting with http:// or https://';

/** Text a person has to write. An empty string satisfies `z.string()` but says nothing. */
export const nonEmpty = () => z.string().min(1, { error: 'Must not be empty' });
