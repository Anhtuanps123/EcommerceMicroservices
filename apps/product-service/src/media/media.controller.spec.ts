import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { MediaController } from './media.controller.js';

describe('MediaController upload validation', () => {
  const directories: string[] = [];
  afterEach(async () => { await Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true }))); });

  it('rejects a file whose bytes do not match its claimed image type and removes it', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'media-test-'));
    directories.push(directory);
    const path = join(directory, 'fake.jpg');
    await writeFile(path, 'not an image');
    const file = { path, filename: 'fake.jpg', mimetype: 'image/jpeg' };
    await expect(new MediaController().upload([file], { protocol: 'http', get: () => 'localhost' })).rejects.toMatchObject({ status: 400 });
    await expect(readFile(path)).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('accepts a PNG signature', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'media-test-'));
    directories.push(directory);
    const path = join(directory, 'valid.png');
    await writeFile(path, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    await expect(new MediaController().upload([{ path, filename: 'valid.png', mimetype: 'image/png' }], { protocol: 'http', get: () => 'localhost' }))
      .resolves.toEqual({ urls: ['http://localhost/uploads/valid.png'] });
  });
});
