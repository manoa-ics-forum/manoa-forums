import 'dotenv/config';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const maxAttempts = 6;
const retryDelayMs = 10_000;
const prismaCli = fileURLToPath(import.meta.resolve('prisma/build/index.js'));
const isAdvisoryLockTimeout = (output) => (
  output.includes('P1002') && output.includes('advisory lock')
);

if (process.env.VERCEL) {
  const directUrl = process.env.DIRECT_URL;
  if (!directUrl) {
    console.error('DIRECT_URL must be configured in Vercel for Prisma migrations.');
    process.exit(1);
  }

  const { hostname } = new URL(directUrl);
  if (hostname.endsWith('.neon.tech') && hostname.includes('-pooler')) {
    console.error("DIRECT_URL must use Neon's direct endpoint, not its pooled endpoint.");
    process.exit(1);
  }
}

for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
  const result = spawnSync(
    process.execPath,
    [prismaCli, 'migrate', 'deploy'],
    { encoding: 'utf8' },
  );
  const stdout = result.stdout ?? '';
  const stderr = result.stderr ?? '';

  if (stdout) process.stdout.write(stdout);
  if (stderr) process.stderr.write(stderr);

  if (result.status === 0) {
    break;
  }

  const output = `${stdout}\n${stderr}`;
  if (!isAdvisoryLockTimeout(output) || attempt === maxAttempts) {
    if (attempt === maxAttempts && isAdvisoryLockTimeout(output)) {
      console.error(`Prisma migration lock remained busy after ${maxAttempts} attempts.`);
    }
    if (result.error) console.error(result.error.message);
    process.exitCode = result.status ?? 1;
    break;
  }

  console.warn(
    `Prisma migration lock is busy. Retrying in ${retryDelayMs / 1000} seconds `
    + `(${attempt}/${maxAttempts - 1}).`,
  );
  await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
}
