const CDN_ORIGIN = "https://disruptinglabs.com";
export const CDN_API_BASE = `${CDN_ORIGIN}/data/api`;
export const CDN_UPLOAD_IMAGES_URL = `${CDN_API_BASE}/uploadImages.php`;
export const CDN_UPLOAD_PDFS_URL = `${CDN_API_BASE}/uploadPDFs.php`;
export const CDN_MAIN_FOLDER = "docknow";

export interface CdnUploadedFile {
  filename: string;
  path: string;
  url: string;
  original_name?: string;
  size?: number;
}

/**
 * Files live at `{CDN_API_BASE}{phpPath}` — e.g.
 * https://disruptinglabs.com/data/api/data/docknow/31/main_image/file.png
 *
 * `https://disruptinglabs.com/data/docknow/...` hits the Disrupting Labs SPA
 * HTML shell and will not render as an image.
 */
export function toPublicCdnUrl(path: string | null | undefined): string {
  if (path == null) return "";
  const trimmed = String(path).trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("/marinas/") ||
    trimmed.startsWith("/images/")
  ) {
    return trimmed;
  }

  const spaShadow = /^https?:\/\/disruptinglabs\.com(\/data\/(?!api\/).+)$/i.exec(
    trimmed,
  );
  if (spaShadow) return `${CDN_API_BASE}${spaShadow[1]}`;

  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("//")) return `https:${trimmed}`;

  const withSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${CDN_API_BASE}${withSlash}`;
}

export function isDocknowCdnUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return /disruptinglabs\.com\/data\//i.test(url) || url.startsWith("/data/");
}

async function parseCdnJson(res: Response): Promise<any> {
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      data?.error || `CDN request failed: ${res.status} ${res.statusText}`,
    );
  }
  return data;
}

function mapUploaded(
  file: { filename?: string; path?: string; original_name?: string; size?: number } | null,
): CdnUploadedFile | null {
  if (!file?.path) return null;
  return {
    filename: file.filename || file.path.split("/").pop() || "file",
    path: file.path,
    url: toPublicCdnUrl(file.path),
    original_name: file.original_name,
    size: file.size,
  };
}

export async function uploadCdnImages(options: {
  entityId: string | number;
  mainImage?: File;
  extraImages?: File[];
}): Promise<{ mainImage: CdnUploadedFile | null; extraImages: CdnUploadedFile[] }> {
  const extraImages = options.extraImages?.filter(Boolean) ?? [];
  if (!options.mainImage && extraImages.length === 0) {
    throw new Error("No image file provided");
  }

  const formData = new FormData();
  formData.append("main_folder", CDN_MAIN_FOLDER);
  formData.append("id", String(options.entityId));
  if (options.mainImage) formData.append("main_image", options.mainImage);
  extraImages.forEach((file) => formData.append("images[]", file));

  const res = await fetch(CDN_UPLOAD_IMAGES_URL, {
    method: "POST",
    body: formData,
  });
  const data = await parseCdnJson(res);
  if (!data?.success) {
    throw new Error(data?.error || "CDN image upload failed");
  }

  return {
    mainImage: mapUploaded(data.main_image),
    extraImages: Array.isArray(data.extra_images)
      ? data.extra_images
          .map((file: any) => mapUploaded(file))
          .filter((file: CdnUploadedFile | null): file is CdnUploadedFile =>
            Boolean(file),
          )
      : [],
  };
}

export async function uploadCdnPdf(
  file: File,
  entityId: string | number,
): Promise<CdnUploadedFile> {
  const formData = new FormData();
  formData.append("main_folder", CDN_MAIN_FOLDER);
  formData.append("id", String(entityId));
  formData.append("pdfs", file);

  const res = await fetch(CDN_UPLOAD_PDFS_URL, {
    method: "POST",
    body: formData,
  });
  const data = await parseCdnJson(res);
  if (!data?.success) {
    throw new Error(data?.error || "CDN document upload failed");
  }
  const uploaded = mapUploaded(data.uploaded?.[0]);
  if (!uploaded) throw new Error("No file URL returned");
  return uploaded;
}

export async function uploadBoatPhoto(
  file: File,
  boatId: number | "temp",
): Promise<string> {
  const { mainImage } = await uploadCdnImages({
    entityId: `boat-${boatId}`,
    mainImage: file,
  });
  if (!mainImage?.url) {
    throw new Error("CDN upload failed: no image URL returned");
  }
  return mainImage.url;
}

export async function deleteCdnImage(options: {
  entityId: string | number;
  imageUrl: string;
}): Promise<void> {
  if (!isDocknowCdnUrl(options.imageUrl)) return;
  const fileName = options.imageUrl.split("/").pop();
  if (!fileName) return;

  const imageType = options.imageUrl.includes("/main_image/") ? "main" : "extra";
  await fetch(CDN_UPLOAD_IMAGES_URL, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      main_folder: CDN_MAIN_FOLDER,
      id: String(options.entityId),
      filename: fileName,
      image_type: imageType,
    }),
  }).catch(() => {
    // Remove the database reference even if the remote file is already gone.
  });
}
