/**
 * Backenddan kelgan rasm URL manzilini yoki rasm obyektini tarmoqqa moslab beradi.
 * Masalan: 'http://localhost:8000/products/back.jpg' yoki { id: 1, image: 'http://...' } bo'lsa,
 * sherigingiz yoki telefoningizdan kirganda ham rasm ochilishi uchun uni
 * nisbiy '/products/back.jpg' formatiga o'tkazadi.
 */
export function getProductImageUrl(imageInput) {
  if (!imageInput) return null;

  const rawUrl =
    typeof imageInput === 'object'
      ? imageInput.image ||
        imageInput.image_url ||
        imageInput.url ||
        imageInput.file ||
        imageInput.photo ||
        imageInput.src ||
        null
      : imageInput;

  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const imageUrl = rawUrl.trim();
  if (!imageUrl) return null;

  // Agar to'liq URL bo'lsa (http://... yoki https://...)
  // uni nisbiy yo'lga aylantirib, proxy orqali yuklaydi
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl.replace(/^https?:\/\/[^/]+/, '');
  }

  if (
    !imageUrl.startsWith('/') &&
    !imageUrl.startsWith('data:') &&
    !imageUrl.startsWith('blob:')
  ) {
    return `/${imageUrl}`;
  }

  // Agar allaqachon /products/... yoki /media/... bo'lsa
  return imageUrl;
}
