import multer from "multer";
import { BlobServiceClient } from "@azure/storage-blob";
import { NextFunction, Router, Response, Request } from "express";
import { createHmac } from 'crypto';
import { ERRORS } from "@utils/error";

import {
  FILE_CREATION_SECRET_KEY,
  AZURE_STORAGE_CONNECTION_STRING,
  CONTAINER_NAME
} from "../config/env.ts";
import { successResponse } from "@utils/response";
import { authenticate } from "@middleware/auth.middleware.ts";

var router = Router();

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const blobServiceClient = BlobServiceClient.fromConnectionString(AZURE_STORAGE_CONNECTION_STRING);
const containerClient = blobServiceClient.getContainerClient(CONTAINER_NAME);

function createFileName(num: number): string {
  const secret = FILE_CREATION_SECRET_KEY || 'default-secret-key'; // Change this for better security
  const hash = createHmac('sha256', secret)
      .update(num.toString())
      .digest('base64')
      .replace(/[^a-zA-Z0-9]/g, '')  // Keep only alphanumeric chars
      .slice(0, 16);                 // Trim to 16 characters

  return hash;
}

router.post("/",
    authenticate,
  // @ts-ignore
  upload.single('image'), 
  async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) {
      throw ERRORS.FILE_NOT_FOUND;
    }

    const fileName = createFileName(Date.now());
    const blockBlobClient = containerClient.getBlockBlobClient(fileName);

    await blockBlobClient.uploadData(req.file.buffer,{
        blobHTTPHeaders: { blobContentType: req.file.mimetype }, // Keep MIME type
      }
    );
    res.send(successResponse({url: blockBlobClient.url}));
  } catch (error) {
    next(error);
  }
});

export default router;