import { generateUploadDropzone, generateUploadButton } from "@uploadthing/react";
import type { OurFileRouter } from "@/app/api/uploadthing/core";

// Typed UploadDropzone component for Guitar Pro file uploads
export const UploadDropzone = generateUploadDropzone<OurFileRouter>();

// Typed UploadButton component for tab image uploads
export const UploadButton = generateUploadButton<OurFileRouter>();
