import { readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';

// Recombine the ordered .partNN files produced by the exporter
// into one WebM, then optionally convert it to MP4.
//
// Usage:
//   node scripts/join-parts.mjs film.webm part01 part02 part03 ...
//   node scripts/join-parts.mjs film.webm downloads/*.part*

const [output, ...inputs] = process.argv.slice(2);

if (!output || inputs.length === 0) {
    console.error('Usage: node scripts/join-parts.mjs <output.webm> <part...>');
    process.exit(1);
}

const ordered = [...inputs].sort((a, b) =>
    basename(a).localeCompare(basename(b), undefined, { numeric: true })
);

const buffers = ordered.map(file => {
    const buffer = readFileSync(resolve(file));
    console.log(`  + ${file} (${buffer.length} bytes)`);
    return buffer;
});

const joined = Buffer.concat(buffers);

writeFileSync(resolve(output), joined);

console.log(`Joined ${ordered.length} parts -> ${output} (${joined.length} bytes)`);
console.log(`Convert to MP4 with: npm run mp4 -- ${output}`);
