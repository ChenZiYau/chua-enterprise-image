const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers/load-ts.cjs');

test('public links resolve slugs and room IDs without double decoding', async () => {
  const records = [
    { id: 'other', slug: 'p1', name: 'Wrong property' },
    { id: 'p1', slug: 'paramount', name: 'Paramount' },
    { id: 'room~p1~u%252', name: 'Paramount — Room D' },
  ];
  const reads = [];
  const { default: Page } = loadTs('app/p/[propertyId]/page.tsx', {
    '@/lib/mainApp': { fetchProperties: async () => records },
    '@/lib/storage': { getIndex: async id => { reads.push(id); return { images: [{ imageUrl: 'https://example.com/photo.png' }] }; } },
    '@/components/PublicGallery': { __esModule: true, default() {} },
  });
  for (const [key, expected] of [['p1','p1'], ['PARAMOUNT','p1'], ['room~p1~u%252','room~p1~u%252']]) {
    const page = await Page({ params: Promise.resolve({ propertyId: key }) });
    assert.equal(page.props.property.id, expected);
    assert.equal(reads.at(-1), expected);
  }
});

test('missing index is empty but inaccessible or corrupt saved indexes are errors', async t => {
  let blobs = [];
  const { getIndex } = loadTs('lib/storage.ts', {
    '@vercel/blob': { list: async () => ({ blobs }) },
  });
  assert.deepEqual((await getIndex('p1')).images, []);
  blobs = [{ pathname: 'vault/p1/index.json', url: 'https://example.com/index.json' }];
  t.mock.method(global, 'fetch', async () => new Response('', { status: 503 }));
  await assert.rejects(getIndex('p1'), /saved gallery/);
  global.fetch = async () => Response.json({ wrong: [] });
  await assert.rejects(getIndex('p1'), /saved gallery/);
  global.fetch = async () => Response.json({ images: [{ id: 'photo' }] });
  assert.equal((await getIndex('p1')).images[0].id, 'photo');
});

test('null gallery save returns 400 without writing', async () => {
  let writes = 0;
  const { PUT } = loadTs('app/api/images/[propertyId]/route.ts', {
    '@/lib/apiAuth': { isAuthorized: () => true },
    '@/lib/storage': { saveIndex: async () => { writes++; } },
  });
  const result = await PUT({ json: async () => null }, { params: Promise.resolve({ propertyId: 'p1' }) });
  assert.equal(result.status, 400);
  assert.equal(writes, 0);
});
