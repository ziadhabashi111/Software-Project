import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { INestApplicationContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { Upload } from '../../uploads/upload.schema';
import { UploadsService } from '../../uploads/uploads.service';
import { User } from '../../users/schemas/user.schema';
import { SEED_EMAIL } from './evaluation-data';
import { testFiles } from './evaluation-files';

/** The seeded images; the frontend serves the same files from public/evaluation. */
export const SITE_IMAGES = Object.keys(testFiles()).filter((name) =>
  /^(image-\d|airline-logo|valid)\.(png|jpg)$/.test(name),
);

const sha = (data: Buffer): string =>
  createHash('sha256').update(data).digest('hex');

/**
 * `--site`: for a deployed site. The seed stores uploads on the computer that
 * runs it, where the deployed backend cannot serve them, so every seeded
 * image is pointed at the copy the frontend serves and the local one removed.
 */
export async function useSiteImages(
  app: INestApplicationContext,
  site: string,
): Promise<number> {
  const db = app.get<Connection>(getConnectionToken());
  const uploads = app.get(UploadsService);
  const directory = resolve(
    app.get(ConfigService).get<string>('UPLOAD_DIR') || 'uploads',
  );
  const files = testFiles();
  const names = new Map(SITE_IMAGES.map((name) => [sha(files[name]), name]));
  const users = await db
    .model(User.name)
    .distinct('_id', { email: SEED_EMAIL });
  const records = await db
    .model<Upload>(Upload.name)
    .find({ ownerId: { $in: users } })
    .lean();

  for (const { filename, url } of records) {
    const name = names.get(sha(await readFile(join(directory, filename))));
    if (!name) throw new Error(`${filename} is not a seeded image`);
    const to = `${site}/evaluation/${name}`;
    const places: [string, string, string][] = [
      ['airlines', 'logoUrl', 'logoUrl'],
      ['hotels', 'photos.url', 'photos.$[i].url'],
      ['posts', 'images.url', 'images.$[i].url'],
      [
        'itineraries',
        'days.activities.images.url',
        'days.$[].activities.$[].images.$[i].url',
      ],
    ];
    for (const [collection, field, target] of places) {
      await db
        .collection(collection)
        .updateMany(
          { [field]: url },
          { $set: { [target]: to } },
          target.includes('$[i]') ? { arrayFilters: [{ 'i.url': url }] } : {},
        );
    }
    await uploads.removeForItem(filename);
  }
  return records.length;
}

/** `https://host` without a path, so image links are always well formed. */
export function assertSite(value: string): string {
  const url = URL.canParse(value) ? new URL(value) : null;
  if (!url || !/^https?:$/.test(url.protocol) || url.pathname !== '/') {
    throw new Error('Give the site as --site https://your-site.vercel.app');
  }
  return url.origin;
}
