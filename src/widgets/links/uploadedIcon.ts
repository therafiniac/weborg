export const ICON_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ICON_SIZE = 64;

export function isUploadedIcon(value: unknown): boolean {
  return (
    typeof value === "string" &&
    value.length <= 24_000 &&
    /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
  );
}

export async function readUploadedIcon(file: File): Promise<string> {
  if (!ICON_IMAGE_TYPES.includes(file.type))
    throw new Error("Choose a PNG, JPEG, or WebP image.");
  if (file.size > MAX_FILE_BYTES)
    throw new Error("Choose an image smaller than 5 MB.");

  const image = await createImageBitmap(file).catch(() => {
    throw new Error("Could not read that image. Try another file.");
  });
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, ICON_SIZE / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not process the icon.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const icon = canvas.toDataURL("image/png");
    if (!isUploadedIcon(icon)) throw new Error("Could not process the icon.");
    return icon;
  } finally {
    image.close();
  }
}
