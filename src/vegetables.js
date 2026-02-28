export const VEGETABLES = [
  { level: 1, name: 'にんじん', nameEn: 'carrot', radius: 36, color: '#f39c12', score: 200, label: '🥕', image: 'carrot.png' },
  { level: 2, name: 'じゃがいも', nameEn: 'potato', radius: 60, color: '#d4ac0d', score: 300, label: '🥔', image: 'potato.png' },
  { level: 3, name: '玉ねぎ', nameEn: 'onion', radius: 96, color: '#f5cba7', score: 400, label: '🧅', image: 'onion.png' },
  { level: 4, name: 'トマト', nameEn: 'tomato', radius: 144, color: '#e74c3c', score: 500, label: '🍅', image: 'tomato.png' },
];

export function getVegetableByLevel(level) {
  return VEGETABLES.find(v => v.level === level) || null;
}
