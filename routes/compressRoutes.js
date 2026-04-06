import express from "express";
import upload from "../utils/fileHelper.js";
import { compressHandler } from "../controllers/compressController.js";

const router = express.Router();

router.post("/compress", upload.single("file"), compressHandler);

export default router;