import { createUploadthing, UploadThingError, type FileRouter } from "uploadthing/server";
import { auth } from "@/lib/auth";
import { getEffectiveRole } from "@/lib/view-as";
import { headers } from "next/headers";

const f = createUploadthing();

// T-02-01: Middleware rejects unauthenticated users and non-teachers (Elevation of Privilege)
// T-02-03: Generic "Unauthorized" error does not reveal whether user exists or their role
export const ourFileRouter = {
  tabImageUploader: f({
    image: {
      maxFileSize: "4MB",
      maxFileCount: 1,
    },
  })
    .middleware(async () => {
      const session = await auth.api.getSession({ headers: await headers() });
      if (!session?.user || (await getEffectiveRole(session.user)) !== "teacher") {
        throw new UploadThingError("Unauthorized");
      }
      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      return { uploadedBy: metadata.userId, fileUrl: file.ufsUrl };
    }),

  guitarProUploader: f({
    blob: {
      maxFileSize: "8MB", // UploadThing supports 8MB, not 10MB; Guitar Pro files are typically 1-5MB
      maxFileCount: 1,
    },
  })
    .middleware(async () => {
      const session = await auth.api.getSession({ headers: await headers() });
      if (!session?.user || (await getEffectiveRole(session.user)) !== "teacher") {
        throw new UploadThingError("Unauthorized");
      }
      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      // file.ufsUrl is the persistent CDN URL stored in lessonSection.fileUrl
      return { uploadedBy: metadata.userId, fileUrl: file.ufsUrl };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
