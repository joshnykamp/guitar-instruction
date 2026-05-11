import { generateUploadDropzone } from "@uploadthing/react";
import type { OurFileRouter } from "@/app/api/uploadthing/core";

// Typed UploadDropzone component for Guitar Pro file uploads
export const UploadDropzone = generateUploadDropzone<OurFileRouter>();
