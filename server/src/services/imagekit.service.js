import ImageKit, { toFile } from "@imagekit/nodejs";
import config from "../config/config.js";

const client = new ImageKit({
  privateKey: config.IMAGEKIT_PRIVATE_KEY,
});

export async function fileUpload(file, fileName) {
  try {
    const response = await client.files.upload({
      file: await toFile(file, fileName),
      fileName,
      folder: "/skymart",
    });

    return response;
  } catch (error) {
    console.error("ImageKit upload error:", error);
    throw error;
  }
}

export async function deleteFile(fileId) {
  try {
    const response = await client.files.delete(fileId);
    return response;
  } catch (error) {
    console.error("ImageKit delete error:", error);
    throw error;
  }
}
