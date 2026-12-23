import type { EditorCommand, EditorResponse } from "./articles";

export async function requestEditor(command: EditorCommand): Promise<EditorResponse> {
  try {
    const response = await fetch("/api/editor", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(command),
    });
    return await response.json();
  } catch {
    return {
      kind: "error",
      message: "Connection interrupted. Check your connection and try again.",
    };
  }
}

export async function prepareCover(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 8 * 1024 * 1024
  ) {
    throw new Error("Choose a JPG, PNG or WebP image up to 8 MB.");
  }
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not process the image.");
    for (const size of [1440, 1080, 800]) {
      const scale = Math.min(1, size / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      context.fillStyle = "white";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const jpeg = canvas.toDataURL("image/jpeg", 0.82);
      if (jpeg.length <= 420000 && jpeg.startsWith("data:image/jpeg;base64,")) return jpeg;
    }
    throw new Error("Choose a smaller image.");
  } finally {
    image.close();
  }
}
