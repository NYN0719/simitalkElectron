import { BASE_OSS_URL } from "@/config/index.js";
export function normalizeCommunityImages(list = []) {
    const normalize = (val) =>
      (Array.isArray(val) ? val : [val]).filter(Boolean);
  
    const replaceUrl = (url) => {
      if (typeof url !== "string" || !url) return url;
      const prefix = url.split("/n")[0];
      return url.replace(prefix, BASE_OSS_URL);
    };
  
    return list.map((item) => {
      const thumbnails = normalize(item.thumbnailImages).map(replaceUrl);
      const originals = normalize(item.images).map(replaceUrl);
  
      return {
        ...item,
        thumbnailImages: thumbnails,
        images: originals.length ? originals : thumbnails,
      };
    });
  }