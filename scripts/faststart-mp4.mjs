/**
 * faststart-mp4.mjs — lossless "fast start" remux for progressive MP4 files.
 *
 * Usage: node scripts/faststart-mp4.mjs <input.mp4> <output.mp4>
 *
 * Moves the moov box (the sample index) in front of the media data so a
 * browser can start playback without first fetching the end of the file.
 * Equivalent in effect to ffmpeg's `-c copy -movflags +faststart`:
 *   - output order is ftyp, moov, then every other top-level box in its
 *     original order (byte-for-byte unchanged);
 *   - the only bytes changed inside moov are the stco/co64 chunk offsets,
 *     each shifted by the distance its mdat box moved.
 * No sample data is decoded or re-encoded.
 *
 * Refuses (exit 1, no output written) when it cannot guarantee a correct
 * result: fragmented files (moof/mvex), more than one moov, offset-bearing
 * boxes it does not rewrite (saio, iloc), chunk offsets outside an mdat, a
 * 32-bit stco overflow, or an output path equal to the input. A file whose
 * moov already precedes its first mdat is reported and left alone.
 *
 * After writing, the output is re-parsed and verified: layout, every
 * non-moov box identical to the input, moov identical except the patched
 * offsets, and every patched offset equal to old + shift.
 *
 * Note: rewriting byte order invalidates hash-bound signatures such as C2PA
 * Content Credentials (c2pa.hash.data) carried in a uuid box.
 */
import { closeSync, fstatSync, openSync, readSync, writeSync, existsSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const CONTAINERS = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts', 'dinf', 'udta', 'tref', 'meta']);
const UNSUPPORTED = new Set(['moof', 'mvex', 'saio', 'iloc', 'mfra', 'sidx']);

function fail(message) { console.error(`faststart-mp4: ${message}`); process.exit(1); }

function topLevelBoxes(fd, size) {
  const boxes = [];
  const head = Buffer.alloc(16);
  let pos = 0;
  while (pos < size) {
    if (size - pos < 8) fail(`truncated box header at ${pos}`);
    readSync(fd, head, 0, 16, pos);
    let length = head.readUInt32BE(0);
    let header = 8;
    const type = head.toString('latin1', 4, 8);
    if (length === 1) { length = Number(head.readBigUInt64BE(8)); header = 16; }
    else if (length === 0) length = size - pos;
    if (length < header || pos + length > size) fail(`invalid ${type} box at ${pos}`);
    boxes.push({ type, start: pos, length, header });
    pos += length;
  }
  return boxes;
}

function readBox(fd, box) {
  const buf = Buffer.alloc(box.length);
  readSync(fd, buf, 0, box.length, box.start);
  return buf;
}

/** Walks a moov buffer; calls onOffsets(type, entriesStart, count) for each stco/co64. */
function walkMoov(buf, onOffsets) {
  function walk(start, end) {
    let pos = start;
    while (pos < end) {
      if (end - pos < 8) fail('truncated box inside moov');
      let length = buf.readUInt32BE(pos);
      let header = 8;
      const type = buf.toString('latin1', pos + 4, pos + 8);
      if (length === 1) { length = Number(buf.readBigUInt64BE(pos + 8)); header = 16; }
      else if (length === 0) length = end - pos;
      if (length < header || pos + length > end) fail(`invalid ${type} box inside moov`);
      if (UNSUPPORTED.has(type)) fail(`unsupported box inside moov: ${type}`);
      if (type === 'stco' || type === 'co64') {
        const count = buf.readUInt32BE(pos + header + 4);
        const entries = pos + header + 8;
        const width = type === 'stco' ? 4 : 8;
        if (entries + count * width > pos + length) fail(`${type} entry table overruns its box`);
        onOffsets(type, entries, count);
      } else if (CONTAINERS.has(type)) {
        walk(pos + header + (type === 'meta' ? 4 : 0), pos + length);
      }
      pos += length;
    }
  }
  walk(buf.readUInt32BE(0) === 1 ? 16 : 8, buf.length);
}

function readOffsets(buf) {
  const list = [];
  walkMoov(buf, (type, entries, count) => {
    for (let i = 0; i < count; i++) {
      const at = entries + i * (type === 'stco' ? 4 : 8);
      list.push({ type, at, value: type === 'stco' ? buf.readUInt32BE(at) : Number(buf.readBigUInt64BE(at)) });
    }
  });
  return list;
}

const [inputArg, outputArg] = process.argv.slice(2);
if (!inputArg || !outputArg) fail('usage: node scripts/faststart-mp4.mjs <input.mp4> <output.mp4>');
const input = resolve(inputArg), output = resolve(outputArg);
if (input === output) fail('output must differ from input');
if (existsSync(output)) fail(`refusing to overwrite existing ${outputArg}`);

const inFd = openSync(input, 'r');
const inSize = fstatSync(inFd).size;
const boxes = topLevelBoxes(inFd, inSize);
const types = boxes.map((b) => b.type);
for (const t of types) if (UNSUPPORTED.has(t)) fail(`unsupported top-level box: ${t} (fragmented or indexed file)`);
const moovs = boxes.filter((b) => b.type === 'moov');
const mdats = boxes.filter((b) => b.type === 'mdat');
if (moovs.length !== 1) fail(`expected exactly one moov, found ${moovs.length}`);
if (!mdats.length) fail('no mdat box');
const moov = moovs[0];
if (moov.start < mdats[0].start) { console.log(`faststart-mp4: already fast-start (${types.join(' ')}); nothing written`); process.exit(0); }

// New order: ftyp (if first), moov, then all remaining boxes in original order.
const rest = boxes.filter((b) => b !== moov);
const order = rest[0]?.type === 'ftyp' ? [rest[0], moov, ...rest.slice(1)] : [moov, ...rest];
let cursor = 0;
const newStart = new Map();
for (const b of order) { newStart.set(b, cursor); cursor += b.length; }
if (cursor !== inSize) fail('internal size mismatch');

// Patch chunk offsets: each must fall inside an mdat payload and moves with that mdat.
const moovBuf = readBox(inFd, moov);
const patched = Buffer.from(moovBuf);
const offsets = readOffsets(moovBuf);
if (!offsets.length) fail('no stco/co64 chunk offsets found');
for (const o of offsets) {
  const box = mdats.find((m) => o.value >= m.start + m.header && o.value < m.start + m.length);
  if (!box) fail(`chunk offset ${o.value} is not inside an mdat`);
  const next = o.value + (newStart.get(box) - box.start);
  if (o.type === 'stco') { if (next > 0xffffffff) fail('stco offset overflow; co64 conversion not supported'); patched.writeUInt32BE(next, o.at); }
  else patched.writeBigUInt64BE(BigInt(next), o.at);
}

// Write: patched moov in its new place, every other box copied unchanged.
const outFd = openSync(output, 'wx');
try {
  const chunk = Buffer.alloc(1 << 20);
  for (const b of order) {
    if (b === moov) { writeSync(outFd, patched, 0, patched.length, newStart.get(b)); continue; }
    for (let done = 0; done < b.length;) {
      const n = Math.min(chunk.length, b.length - done);
      readSync(inFd, chunk, 0, n, b.start + done);
      writeSync(outFd, chunk, 0, n, newStart.get(b) + done);
      done += n;
    }
  }
} finally { closeSync(outFd); }

// Verify the written file independently of the in-memory plan.
const vFd = openSync(output, 'r');
try {
  const vSize = fstatSync(vFd).size;
  if (vSize !== inSize) throw new Error(`size ${vSize} != ${inSize}`);
  const vBoxes = topLevelBoxes(vFd, vSize);
  const vTypes = vBoxes.map((b) => b.type);
  if (vTypes.join(' ') !== order.map((b) => b.type).join(' ')) throw new Error(`layout ${vTypes.join(' ')}`);
  const vMoov = vBoxes.find((b) => b.type === 'moov');
  if (vMoov.start > vBoxes.find((b) => b.type === 'mdat').start) throw new Error('moov still after mdat');
  // Every non-moov box identical, compared in 1 MiB slices.
  const a = Buffer.alloc(1 << 20), c = Buffer.alloc(1 << 20);
  order.forEach((b, i) => {
    if (b === moov) return;
    const nb = vBoxes[i];
    if (nb.length !== b.length || nb.type !== b.type) throw new Error(`box ${i} changed`);
    for (let done = 0; done < b.length;) {
      const n = Math.min(a.length, b.length - done);
      readSync(inFd, a, 0, n, b.start + done); readSync(vFd, c, 0, n, nb.start + done);
      if (a.compare(c, 0, n, 0, n) !== 0) throw new Error(`${b.type} box bytes differ`);
      done += n;
    }
  });
  // moov identical except offsets; each offset shifted by its mdat's move; offsets land on the same bytes.
  const vMoovBuf = readBox(vFd, vMoov);
  if (vMoovBuf.length !== moovBuf.length) throw new Error('moov size changed');
  const vOffsets = readOffsets(vMoovBuf);
  if (vOffsets.length !== offsets.length) throw new Error('offset count changed');
  const masked = (buf, list) => { const m = Buffer.from(buf); for (const o of list) m.fill(0, o.at, o.at + (o.type === 'stco' ? 4 : 8)); return m; };
  if (masked(moovBuf, offsets).compare(masked(vMoovBuf, vOffsets)) !== 0) throw new Error('moov changed outside chunk offsets');
  const probeOld = Buffer.alloc(16), probeNew = Buffer.alloc(16);
  offsets.forEach((o, i) => {
    const box = mdats.find((m) => o.value >= m.start && o.value < m.start + m.length);
    const shift = newStart.get(box) - box.start;
    if (vOffsets[i].value !== o.value + shift) throw new Error(`offset ${i} not shifted by ${shift}`);
    readSync(inFd, probeOld, 0, 16, o.value); readSync(vFd, probeNew, 0, 16, vOffsets[i].value);
    if (probeOld.compare(probeNew) !== 0) throw new Error(`chunk ${i} does not point at the same bytes`);
  });
  const shifts = [...new Set(mdats.map((m) => newStart.get(m) - m.start))];
  console.log(JSON.stringify({ ok: true, input: inputArg, output: outputArg, bytes: vSize, before: types.join(' '), after: vTypes.join(' '), moovBytes: moov.length, chunkOffsetsPatched: offsets.length, mdatShift: shifts }));
} catch (error) {
  closeSync(vFd); closeSync(inFd);
  rmSync(output, { force: true });
  fail(`verification failed, output removed: ${error.message}`);
}
closeSync(vFd); closeSync(inFd);
