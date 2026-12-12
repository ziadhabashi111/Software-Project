import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { getConnectionToken } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import { configureApp } from '../../app.setup';
import { Flight } from '../../flights/schemas/flight.schema';
import { ExchangeRates } from '../../itineraries/budget/fx/exchange-rates.schema';
import { User } from '../../users/schemas/user.schema';
import { assertDate } from './evaluation-data';
import { testFiles } from './evaluation-files';
import { assertSite, useSiteImages } from './evaluation-images';
import { EvaluationReset } from './evaluation-reset';
import { EvaluationSeeder, ManifestEntry } from './evaluation-seeder';

/** Git ignores it: it holds the cookie of the prepared inactive session. */
const OUTPUT = resolve('evaluation-output');
const COMMANDS = ['seed', 'reapply', 'reset', 'fx-stale'];
const USAGE = `Usage: npm run seed:evaluation -- <${COMMANDS.join('|')}> --confirm <database name> [--date YYYY-MM-DD] [--site https://deployed-site]`;

/**
 * `npm run seed:evaluation`: the data of the final evaluation's Seed List
 * (docs/evaluation-seed.md). It writes to the database in MONGODB_URI, so it
 * first says which one that is and stops unless `--confirm` names it.
 */
async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      date: { type: 'string' },
      confirm: { type: 'string' },
      site: { type: 'string' },
    },
  });
  const command = positionals[0];
  if (!COMMANDS.includes(command)) throw new Error(USAGE);
  const seeds = command === 'seed';
  const needsApi = seeds || command === 'reapply';
  const date = seeds
    ? assertDate(values.date)
    : new Date().toISOString().slice(0, 10);

  const site = values.site ? assertSite(values.site) : null;

  // Only for this process; must be set before AppModule reads the settings.
  const webhookSecret = `whsec_${randomBytes(24).toString('hex')}`;
  process.env.STRIPE_WEBHOOK_SECRET = webhookSecret;
  process.env.SMTP_HOST = ''; // the seeded addresses do not exist
  process.env.NODE_ENV = 'test'; // no rate limits for one busy client
  const { AppModule } = await import('../../app.module.js');

  const app = await NestFactory.create(AppModule, {
    rawBody: true,
    logger: ['error'],
  });
  try {
    const db = app.get<Connection>(getConnectionToken());
    console.log(
      `Database "${db.name}": ${await db.model(User.name).countDocuments()} accounts, ${await db.model(Flight.name).countDocuments()} flights.`,
    );
    if (values.confirm !== db.name) {
      throw new Error(
        `Nothing was changed. If this is the right database, add: --confirm ${db.name}`,
      );
    }
    if (needsApi) checkSettings(seeds);

    if (command === 'fx-stale') {
      await db
        .model<ExchangeRates>(ExchangeRates.name)
        .updateMany(
          {},
          { $set: { fetchedAt: new Date(Date.now() - 86_400_000) } },
        );
      console.log('The cached exchange rates are now from yesterday.');
      return;
    }
    if (command !== 'reapply') {
      const deleted = await new EvaluationReset(app).run();
      console.log(`Old evaluation data removed (${deleted} records).`);
      if (!seeds) return;
    }
    const seeder = new EvaluationSeeder(app, {
      date,
      password: process.env.SEED_PASSWORD ?? '',
      webhookSecret,
      baseUrl: await listen(app),
      log: (line) => console.log(line),
    });
    if (seeds) {
      await seeder.run();
      if (site) {
        const moved = await useSiteImages(app, site);
        console.log(`- ${moved} images now come from ${site}/evaluation`);
      }
    } else await seeder.reapply();
    await writeOutput(seeder, seeds ? date : null);
  } finally {
    await app.close();
  }
}

function checkSettings(pays: boolean): void {
  const password = process.env.SEED_PASSWORD ?? '';
  if (!/^(?=.*[A-Za-z])(?=.*\d).{8,60}$/.test(password)) {
    throw new Error(
      'Set SEED_PASSWORD first: 8 to 60 characters, with a letter and a digit',
    );
  }
  if (pays && !process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_')) {
    throw new Error('STRIPE_SECRET_KEY must be a Stripe test key (sk_test_)');
  }
}

async function listen(app: INestApplication): Promise<string> {
  configureApp(app);
  await app.listen(0, '127.0.0.1');
  const { port } = (
    app.getHttpServer() as { address(): { port: number } }
  ).address();
  return `http://127.0.0.1:${port}/api`;
}

/** The manifest, the S1 cookie and the files for the upload checks. */
async function writeOutput(
  seeder: EvaluationSeeder,
  date: string | null,
): Promise<void> {
  await mkdir(join(OUTPUT, 'files'), { recursive: true });
  await writeFile(join(OUTPUT, 's1-cookie.txt'), `${seeder.inactiveCookie}\n`, {
    mode: 0o600,
  });
  const name = date ? 'manifest.md' : 'reapplied.md';
  await writeFile(join(OUTPUT, name), manifest(seeder.manifest, date));
  for (const [file, data] of Object.entries(testFiles())) {
    await writeFile(join(OUTPUT, 'files', file), data);
  }
  console.log(`Done. Every record is listed in ${join(OUTPUT, name)}`);
}

function manifest(entries: ManifestEntry[], date: string | null): string {
  const rows = entries.map(
    ({ seedId, what, id }) =>
      `| ${seedId} | ${what.replaceAll('|', '/')} | ${id ?? ''} |`,
  );
  return [
    `# Evaluation data${date ? `, D = ${date}` : ': items created again'}`,
    '',
    `Written ${new Date().toISOString()}. Every account uses SEED_PASSWORD.`,
    '',
    '| Seed ID | What | Record ID |',
    '|---|---|---|',
    ...rows,
    '',
  ].join('\n');
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
