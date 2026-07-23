// Перекодовує вибране зображення у JPEG через canvas і зменшує до maxDim.
// Це вирішує дві проблеми: (1) формат — провайдери ШІ приймають лише jpeg/png/gif/webp,
// а браузер декодує й HEIC (iPhone) → віддаємо назад як JPEG; (2) розмір — великі фото
// з телефона стискаються, менше трафіку й токенів.
// Кидає помилку, якщо браузер не зміг декодувати файл (напр. HEIC у Chrome).
export async function imageToJpeg(file: File, maxDim = 1600, quality = 0.9): Promise<File> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("read failed"));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("decode failed"));
    image.src = dataUrl;
  });

  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");
  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", quality),
  );
  if (!blob) throw new Error("encode failed");

  return new File([blob], "photo.jpg", { type: "image/jpeg" });
}
