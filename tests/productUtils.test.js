const {
  normalizeCsvRow,
  buildQuery,
  normalizeProductForExport,
} = require('../controllers/productUtils');

describe('productUtils', () => {
  test('normalizeCsvRow returns normalized product object from CSV row', () => {
    const row = {
      Handle: 'valentine-heart-midi-dress',
      Title: 'Valentine Heart Midi Dress',
      'Body (HTML)': '<p>Heart midi gown</p>',
      Vendor: 'Sumi Vastra',
      'Product Type': 'dresses',
      Tags: 'red, cotton',
      'Variant Price': '949',
      'Variant SKU': 'SKU1',
      'Option1 Value': 'S',
      'Option2 Value': 'Red',
      'Variant Inventory Qty': '5',
      'Image Src': 'https://example.com/image.jpg',
    };

    const product = normalizeCsvRow(row);

    expect(product).toMatchObject({
      handle: 'valentine-heart-midi-dress',
      title: 'Valentine Heart Midi Dress',
      description: '<p>Heart midi gown</p>',
      vendor: 'Sumi Vastra',
      productType: 'dresses',
      tags: ['red', 'cotton'],
      status: 'active',
      images: [{ src: 'https://example.com/image.jpg' }],
    });
    expect(product.variants).toHaveLength(1);
    expect(product.variants[0]).toMatchObject({
      price: 949,
      sku: 'SKU1',
      options: { color: 'Red', size: 'S' },
      inventory: { quantity: 5 },
    });
  });

  test('buildQuery returns case-insensitive search filters', () => {
    const query = buildQuery({ color: 'black', size: 'M', category: 't-shirts' });

    expect(query.productType).toHaveProperty('$regex');
    expect(query.variants).toHaveProperty('$elemMatch');
    expect(query.variants.$elemMatch['options.color']).toHaveProperty('$regex');
    expect(query.variants.$elemMatch['options.size']).toHaveProperty('$regex');
  });

  test('normalizeProductForExport removes _id and nested ids, filtering variant results', () => {
    const raw = {
      _id: 'product-id',
      title: 'Test Product',
      handle: 'test-product',
      tags: ['red'],
      variants: [
        { _id: 'variant-1', options: { color: 'Red', size: 'S' }, inventory: { quantity: 2 }, price: 100 },
        { _id: 'variant-2', options: { color: 'Blue', size: 'M' }, inventory: { quantity: 1 }, price: 110 },
      ],
    };

    const normalized = normalizeProductForExport(raw, { color: 'red' });

    expect(normalized._id).toBeUndefined();
    expect(normalized.variants).toHaveLength(1);
    expect(normalized.variants[0]._id).toBeUndefined();
    expect(normalized.variants[0].options.color).toBe('Red');
  });
});
