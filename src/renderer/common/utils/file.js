/**
 * 
 * @param {*} fileUrl 文件url 必填
 * @param {*} fileType 文件类型 非必填
 * @returns 
 */
const getFileTypeImagesByUrlOrType = (fileUrl,fileType) => {
    const defaultImage = new URL("@/assets/images/filetype/filetype_5.png", import.meta.url).href;
    const fileTypeImages = {
        0: new URL("@/assets/images/filetype/filetype_0.png", import.meta.url).href,
        1: new URL("@/assets/images/filetype/filetype_1.png", import.meta.url).href,
        2: new URL("@/assets/images/filetype/filetype_2.png", import.meta.url).href,
        3: new URL("@/assets/images/filetype/filetype_3.png", import.meta.url).href,
        4: new URL("@/assets/images/filetype/filetype_4.png", import.meta.url).href,
        5: new URL("@/assets/images/filetype/filetype_5.png", import.meta.url).href,
        6: new URL("@/assets/images/filetype/filetype_6.png", import.meta.url).href,
      };
    if (!fileUrl) {
        return defaultImage;
    }
    if (fileType) {
        try {
            const fileType = Number(fileType);
            return fileTypeImages[fileType]??getFileTypeImagesByUrl(fileUrl);
        } catch (error) {
            return getFileTypeImagesByUrl(fileUrl);
        }
    }
};

const getFileTypeImagesByUrl = (fileUrl) => {
    const defaultImage = new URL("@/assets/images/filetype/filetype_5.png", import.meta.url).href;
    if (!fileUrl) {
        return defaultImage;
    }
    try {
        const fileSuffix = fileUrl.split(".").pop().toLowerCase();
        if (!fileSuffix) {
            return defaultImage;
        }
        const fileTypeImages = {
            "jpg,png,jpeg,gif,bmp,webp": new URL(
                "@/assets/images/filetype/filetype_0.png",
                import.meta.url
            ).href,
            "mp4,avi,mov,wmv,flv,mkv": new URL(
                "@/assets/images/filetype/filetype_1.png",
                import.meta.url
            ).href,
            "docx,doc": new URL(
                "@/assets/images/filetype/filetype_2.png",
                import.meta.url
            ).href,
            "xlsx,xls": new URL(
                "@/assets/images/filetype/filetype_3.png",
                import.meta.url
            ).href,
            pdf: new URL("@/assets/images/filetype/filetype_4.png", import.meta.url).href,
            "zip,7z": new URL("@/assets/images/filetype/filetype_6.png", import.meta.url)
                .href,
        };
        let result = defaultImage;
        Object.keys(fileTypeImages).forEach((key) => {
            const suffixes = key.split(",");
            if (suffixes.includes(fileSuffix)) {
                result = fileTypeImages[key];
            }
        });
        return result;
    } catch (error) {
        return defaultImage;
    }
}

export { getFileTypeImagesByUrl, getFileTypeImagesByUrlOrType };