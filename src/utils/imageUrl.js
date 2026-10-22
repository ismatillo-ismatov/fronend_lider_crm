/**
 * Backenddan kelgan rasm URL manzilini tarmoqqa moslab beradi.
 * Masalan: 'http://localhost:8000/products/back.jpg' bo'lsa,
 * sherigingiz yoki telefoningizdan kirganda ham rasm ochilishi uchun uni
 * nisbiy '/products/back.jpg' formatiga o'tkazadi.
 */
export function getProductImageUrl(imageUrl) {
  if (!imageUrl) return null;

  // Agar to'liq URL bo'lsa (http://... yoki https://...)
  // uni nisbiy yo'lga aylantirib, proxy orqali yuklaydi
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl.replace(/^https?:\/\/[^/]+/, '');
  }

  // Agar allaqachon /products/... yoki /media/... bo'lsa
  return imageUrl;
}
