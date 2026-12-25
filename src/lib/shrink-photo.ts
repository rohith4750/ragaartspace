/**
 * Makes a photo smaller in the browser before it is uploaded. Photos from a phone are
 * often too big for the server and slow to load. This also removes hidden details,
 * such as where the photo was taken.
 */
export async function shrinkPhoto(file: File, maxSide: number) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext('2d')!;
    // JPEG has no transparency, so see-through parts would turn black.
    context.fillStyle = 'white';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    if (!blob) throw new Error('The browser could not save the photo');
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    throw new Error(`We could not open ${file.name}. Please try a JPG or PNG photo.`);
  } finally {
    URL.revokeObjectURL(url);
  }
}
