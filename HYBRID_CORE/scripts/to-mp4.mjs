import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Convert an exported WebM into a broadly compatible MP4 (H.264).
// Usage: node scripts/to-mp4.mjs [input.webm] [output.mp4]

const input = resolve(process.argv[2] ?? 'export.webm');
const output = resolve(process.argv[3] ?? input.replace(/\.webm$/i, '.mp4'));

if (!existsSync(input)) {
    console.error(`Input not found: ${input}`);
    process.exit(1);
}

execFileSync('ffmpeg', [
    '-y',
    '-i', input,
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    output
], { stdio: 'inherit' });

console.log(`MP4 written: ${output}`);
