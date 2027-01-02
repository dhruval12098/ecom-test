import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findIn, markFound } from '../lib/find.ts';

const NAMES = [
  'TRS Red Lentils (500g-2kg)', 'TRS Toor Dal (500g-2kg)', 'India Gate Basmati Rice 5kg', 'Laila Basmati Rice 10kg', 'Annam Brown Sona Masoori Rice', 'TRS Chilli Powder', 'Heera Pink Peanuts 375g',
  'TRS Dalchini Cinnamon Stick', 'Aashirvaad Whole Wheat Atta', 'TRS Cumin Seeds 100g', 'Pricing', 'Gits Idli Mix 200g', 'Crème Caramel', 'TRS Brown Chick Peas', 'Fresh Okra'
];
const search = (text, names = NAMES) => {
  const { lists, isClosest } = findIn([names.map((label) => ({ item: label, label }))], text);
  return { found: lists[0].found, isClosest };
};
const first = (text) => search(text).found[0];

test('search: the beginning of words, in any order, the best first', () => {
  assert.equal(first('bas'), 'Laila Basmati Rice 10kg');
  assert.equal(first('rice laila'), 'Laila Basmati Rice 10kg');
  assert.deepEqual(search('basmati 5kg').found, ['India Gate Basmati Rice 5kg']);
  assert.equal(search('rice').found.length, 3, 'never "Pricing"');
  assert.equal(search('rice').isClosest, false);
});

test('search: other spellings, plurals, languages and glued words', () => {
  for (const [text, name] of [['daal', 'TRS Toor Dal (500g-2kg)'], ['chilly', 'TRS Chilli Powder'], ['peanut', 'Heera Pink Peanuts 375g'], ['jeera', 'TRS Cumin Seeds 100g'], ['komijn', 'TRS Cumin Seeds 100g'], ['idly', 'Gits Idli Mix 200g'],
    ['kaneel', 'TRS Dalchini Cinnamon Stick'], ['bhindi', 'Fresh Okra'], ['creme', 'Crème Caramel'], ['CRÈME', 'Crème Caramel'], ['chickpeas', 'TRS Brown Chick Peas'], ['basmatirice', 'Laila Basmati Rice 10kg'], ['wheat flour', 'Aashirvaad Whole Wheat Atta']]) assert.equal(first(text), name, text);
  assert.ok(search('dal').found.includes('TRS Red Lentils (500g-2kg)'));
});

test('search: typing mistakes, and the closest when not every word fits', () => {
  for (const [text, name] of [['basmti rice', 'Laila Basmati Rice 10kg'], ['lentlis', 'TRS Red Lentils (500g-2kg)'], ['cinamon', 'TRS Dalchini Cinnamon Stick'], ['massori', 'Annam Brown Sona Masoori Rice'], ['aashirvad', 'Aashirvaad Whole Wheat Atta']]) assert.equal(first(text), name, text);
  assert.deepEqual([first('brown sona rice organic'), search('brown sona rice organic').isClosest], ['Annam Brown Sona Masoori Rice', true]);
});

test('search: nothing for nonsense, signs or an empty text, and a long text does no harm', () => {
  for (const text of ['', '   ', '!!!', 'zzzz', 'qwxyv', '(.*)+$', '%']) assert.deepEqual(search(text).found, [], text);
  const start = Date.now();
  search('basmti '.repeat(3000), Array.from({ length: 2000 }, (_, i) => `${NAMES[i % NAMES.length]} ${i}`));
  assert.ok(Date.now() - start < 1500);
});

test('search: numbers of phones and codes are found in the middle, short numbers only whole', () => {
  assert.deepEqual(search('470123', ['+32470123456', 'x']).found, ['+32470123456']);
  assert.deepEqual(search('12', ['Order 120', 'Order 12']).found, ['Order 12']);
});

test('search: a guess waits until all lists are there', () => {
  assert.deepEqual(findIn([[{ item: 1, label: 'Basmati' }]], 'basmti', false).lists[0].found, []);
});

test('search: the letters that fit are marked', () => {
  assert.deepEqual(markFound('Basmati Rice', 'bas').filter(({ isHit }) => isHit).map(({ text }) => text), ['Bas']);
  assert.equal(markFound('Crème (1kg)', 'creme').map(({ text }) => text).join(''), 'Crème (1kg)');
});
