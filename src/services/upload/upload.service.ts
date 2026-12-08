import { privateClient } from "@/lib/apiClient";
import { UploadPayload } from "./upload.types";

export const uploadService = {
    upload: async (data: UploadPayload) => {
        const formData = new FormData();
        formData.append('file', data.file);
        formData.append('folder', data.folder)

        const response = await privateClient.post('/upload', formData, {
            headers: {
                "Content-Type": "multipart/form-data"
            }
        });
        return response.data
    },
    imageUpload: async (data: UploadPayload) => {
        const formData = new FormData();
        formData.append('image', data.file);
        formData.append('folder', data.folder);

        const response = await privateClient.post('/upload/image', formData, {
            headers: {
                "Content-Type": "multipart/form-data"
            }
        })

        return response.data;
    }
}