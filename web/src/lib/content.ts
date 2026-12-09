import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Static page bodies, ported from the old public/pages/*.html. They are our
 * own files, read at build/request time on the server, never user input.
 */
export function readContent(name: string): string {
  return readFileSync(path.join(process.cwd(), 'src', 'content', `${name}.html`), 'utf8');
}
