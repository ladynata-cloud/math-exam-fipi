/* MX7 v1. This is an offline answer sheet, not a signed grade.
 * Keep the field order compatible with the shared prototype. */
(function (root) {
  'use strict';
  const numbers = [1, 2, 3, 4, 5, 6, 8, 9, 10];
  const alphabet = '0123456789-,./';
  const utf8 = new TextEncoder();
  const decoder = new TextDecoder('utf-8', {fatal: true, ignoreBOM: true});

  function checksum(bytes) {
    let hash = 0x811c9dc5;
    for (const byte of [77, 88, 55, 178, ...bytes]) hash = Math.imul(hash ^ byte, 0x01000193);
    return ((hash >>> 16) ^ hash) & 65535;
  }

  function encode({seed, elapsedSec, pauseUsed, name, answers, anchors, doubts}) {
    const time = Math.min(32767, Math.max(0, Math.round(elapsedSec))) | (pauseUsed ? 32768 : 0);
    let mask = 0;
    for (let i = 1; i <= 10; i++) if (doubts[i]) mask |= 1 << (i - 1);
    const steps = [5, 8, 9].reduce((acc, id, i) => acc | (((anchors[id] ?? -1) + 1) << (2 * i)), 0);
    const label = utf8.encode((name || '').trim().slice(0, 14));
    const row = answers[7] || {};
    const grid = ['A', 'B', 'V'].reduce((n, key) => n * 6 + Number(row[key] || 0), 0);
    const bytes = [1, seed >> 8, seed & 255, time >> 8, time & 255, mask >> 8, mask & 255,
      steps, label.length, ...label, grid];

    // Common answers take four bits per character. 15 ends a number, 14 starts UTF-8.
    const halves = [];
    for (const id of numbers) {
      const value = (answers[id] || '').trim().replace(/−/g, '-').slice(0, 16);
      const digits = [...value].map(ch => alphabet.indexOf(ch));
      if (digits.includes(-1)) {
        const chunk = utf8.encode(value);
        halves.push(14);
        for (const byte of [chunk.length, ...chunk]) {
          halves.push(byte >> 4, byte & 15);
        }
      } else halves.push(...digits, 15);
    }
    if (halves.length % 2) halves.push(15);
    for (let i = 0; i < halves.length; i += 2) bytes.push(halves[i] * 16 + halves[i + 1]);
    const check = checksum(bytes);
    bytes.push(check >> 8, check & 255);
    return 'MX7-' + btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decode(token) {
    if (!/^MX7-[A-Za-z0-9_-]{23,700}$/.test(token)) return null;
    try {
      const bytes = Array.from(atob(token.slice(4).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      const [hi, lo] = bytes.splice(-2);
      const seed = bytes[1] * 256 + bytes[2];
      if (checksum(bytes) !== hi * 256 + lo || bytes[0] !== 1 || seed < 1000 || seed > 9999) return null;
      const time = bytes[3] * 256 + bytes[4];
      const mask = bytes[5] * 256 + bytes[6];
      const doubts = {}, anchors = {}, answers = {7: {}};
      for (let i = 1; i <= 10; i++) if (mask & (1 << (i - 1))) doubts[i] = true;
      [5, 8, 9].forEach((id, i) => {
        const choice = (bytes[7] >> (2 * i)) & 3;
        if (choice) anchors[id] = choice - 1;
      });
      const end = 9 + bytes[8];
      const name = decoder.decode(Uint8Array.from(bytes.slice(9, end)));
      let grid = bytes[end];
      for (const key of ['V', 'B', 'A']) {
        answers[7][key] = String(grid % 6 || '');
        grid = Math.floor(grid / 6);
      }
      const halves = bytes.slice(end + 1).flatMap(b => [b >> 4, b & 15]);
      let pos = 0;
      const readByte = () => halves[pos++] * 16 + halves[pos++];
      for (const id of numbers) {
        if (halves[pos] === 14) {
          pos++;
          const length = readByte();
          if (length > 48 || pos + length * 2 > halves.length) return null;
          answers[id] = decoder.decode(Uint8Array.from({length}, readByte));
        } else {
          let value = '';
          while (halves[pos] < 14 && value.length < 16) value += alphabet[halves[pos++]];
          if (halves[pos++] !== 15) return null;
          answers[id] = value;
        }
      }
      const data = {seed, elapsedSec: time & 32767, pauseUsed: !!(time & 32768), name, answers, anchors, doubts};
      // Also reject invalid flags, padding, trailing data and noncanonical encodings.
      return encode(data) === token ? data : null;
    } catch { return null; }
  }

  function extract(text) {
    return [...new Set(text.match(/MX7-[A-Za-z0-9_-]*/g) || [])];
  }

  const api = {encode, decode, extract};
  if (typeof module !== 'undefined') module.exports = api;
  else root.Mcko7Code = api;
})(globalThis);
