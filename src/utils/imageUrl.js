/**
 * Backenddan kelgan rasm URL manzilini tarmoqqa moslab beradi.
 * Masalan: 'http://localhost:8000/products/back.jpg' bo'lsa,
 * sherigingiz yoki telefoningizdan kirganda ham rasm ochilishi uchun uni
 * nisbiy '/products/back.jpg' formatiga o'tkazadi.
 */
export function getProductImageUrl(imageUrl) {
  if (!imageUrl) return null;

  // Agar to'liq URL bo'lsa (http://localhost:8000/...)
  if (imageUrl.startsWith('http://localhost:8000') || imageUrl.startsWith('http://127.0.0.1:8000')) {
    return imageUrl.replace(/http:\/\/(localhost|127\.0\.0\.1):8000/, '');
  }

  // Agar allaqachon /products/... yoki /media/... bo'lsa
  return imageUrl;
}
