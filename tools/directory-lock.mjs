// Encrypts / decrypts the app list shown on the PIN-locked directory page (index.html).
// The plain list is never stored in this repo.
//
//   Decrypt current list to a file:  PIN=xxxx node tools/directory-lock.mjs decrypt list.html
//   Encrypt an edited list back in:  PIN=xxxx node tools/directory-lock.mjs encrypt list.html
//
// Format: PBKDF2-SHA256 (ITER iterations) -> AES-GCM-256. Must match the page's script.
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const ITER = 310000;
const PAGE = new URL('../index.html', import.meta.url);
const [mode, file] = process.argv.slice(2);
const pin = process.env.PIN;
if (!pin || !file || !['encrypt', 'decrypt'].includes(mode)) {
  console.error('Usage: PIN=xxxx node tools/directory-lock.mjs encrypt|decrypt <list.html>');
  process.exit(1);
}
const b64 = (u8) => Buffer.from(u8).toString('base64');
const unb64 = (s) => new Uint8Array(Buffer.from(s, 'base64'));
async function key(salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const page = readFileSync(PAGE, 'utf8');
const re = /const LOCKED=(\{[^\n]*\});/;

if (mode === 'decrypt') {
  const L = JSON.parse(page.match(re)[1]);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(L.iv) }, await key(unb64(L.salt)), unb64(L.ct));
  writeFileSync(file, new TextDecoder().decode(pt));
  console.log('Decrypted list written to', file);
} else {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(salt),
    new TextEncoder().encode(readFileSync(file, 'utf8'))));
  const L = JSON.stringify({ salt: b64(salt), iv: b64(iv), ct: b64(ct), iter: ITER });
  writeFileSync(PAGE, page.replace(re, () => `const LOCKED=${L};`));
  console.log('index.html updated with the encrypted list');
}
