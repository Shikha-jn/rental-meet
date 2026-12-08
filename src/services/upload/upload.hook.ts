import { useMutation } from "@tanstack/react-query"
import { uploadService } from "./upload.service"

export const useUpload = () => {
    return useMutation({
        mutationFn: uploadService.upload
    })
}