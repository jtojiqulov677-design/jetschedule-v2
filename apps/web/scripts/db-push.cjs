// Brings the database schema up to date during a deploy (npm run vercel-build).
// Schema changes go over the direct connection (DATABASE_URL_UNPOOLED, set by
// the Vercel + Neon integration): a connection pooler is not meant for them.
const { execSync } = require('child_process');

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set: the database schema cannot be updated.');
  process.exit(1);
}
execSync('npx prisma db push --skip-generate', {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: url },
});
