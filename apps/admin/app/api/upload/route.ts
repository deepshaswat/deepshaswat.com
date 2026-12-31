import crypto from "node:crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { NextResponse } from "next/server";
import { requireAdmin } from "@repo/actions/server";

interface UploadRequestBody {
  fileType: string;
}

// Initialize the S3 client
const s3 = new S3Client({
  region: process.env.AWS_REGION ?? "us-east-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "",
  },
});

// Allowlist of raster image MIME types -> file extension; excludes svg+xml and any active-content types
const ALLOWED_MIME_EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function POST(request: Request): Promise<NextResponse> {
  await requireAdmin();
  try {
    const body = (await request.json()) as UploadRequestBody;
    const { fileType } = body;

    // Reject missing or non-allowlisted MIME types before presigning; extension derives from the map, not client input
    const fileExtension = ALLOWED_MIME_EXTENSIONS[fileType];
    if (!fileExtension) {
      return NextResponse.json(
        { error: "Unsupported file type" },
        { status: 400 },
      );
    }

    const key = `${crypto.randomUUID()}.${fileExtension}`;

    // Create the command for the PUT operation
    const command = new PutObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET_NAME ?? "",
      Key: key,
      ContentType: fileType,
    });

    // Generate the presigned URL
    const uploadURL = await getSignedUrl(s3, command, { expiresIn: 600 });

    return NextResponse.json({
      uploadURL,
      s3URL: `https://${process.env.AWS_S3_BUCKET_NAME ?? ""}.s3.amazonaws.com/${key}`,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to generate upload URL" },
      { status: 500 },
    );
  }
}
