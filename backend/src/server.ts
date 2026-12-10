
import "dotenv/config";
import express from "express";
import cors from "cors";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import multer from "multer";
import { fal } from "@fal-ai/client";
import authRouter from "./auth.js";

const app = express();

const PORT = Number(process.env.PORT) || 5000;

const FRONTEND_URL =
  process.env.FRONTEND_URL || "http://localhost:5173";

const DATASET_PATH = path.join(
  process.cwd(),
  "dataset",
  "prompts.json"
);

// ------------------------------------
// fal AI Configuration
// ------------------------------------

const FAL_KEY = process.env.FAL_KEY;

if (FAL_KEY) {
  fal.config({
    credentials: FAL_KEY,
  });
}

// ------------------------------------
// Generation Settings Types
// ------------------------------------

type GenerationSettings = {
  aspectRatio: "1:1" | "16:9" | "9:16" | "4:3";
  style:
    | "Realistic"
    | "Cinematic"
    | "Anime"
    | "3D"
    | "Digital Art";
  quality: "Standard" | "High";
  duration: "5" | "10";
};

type FalImageResult = {
  images?: Array<{
    url: string;
    width?: number;
    height?: number;
    content_type?: string;
  }>;
  prompt?: string;
  seed?: number;
};

// ------------------------------------
// Approved fal Models
// ------------------------------------

const APPROVED_IMAGE_MODELS = [
  "fal-ai/flux/schnell",
  "fal-ai/flux/dev",
  "fal-ai/nano-banana",
  "fal-ai/nano-banana-2",
  "openai/gpt-image-2",
] as const;

const DEFAULT_IMAGE_MODEL = "fal-ai/flux/schnell";
const IMAGE_EDIT_MODEL = "fal-ai/nano-banana/edit";

// ------------------------------------
// Aspect Ratio Configuration
// ------------------------------------

const aspectRatioMap = {
  "1:1": "square_hd",
  "16:9": "landscape_16_9",
  "9:16": "portrait_16_9",
  "4:3": "landscape_4_3",
} as const;

// ------------------------------------
// Validation Constants
// ------------------------------------

const validAspectRatios = [
  "1:1",
  "16:9",
  "9:16",
  "4:3",
];

const validStyles = [
  "Realistic",
  "Cinematic",
  "Anime",
  "3D",
  "Digital Art",
];

const validQualities = [
  "Standard",
  "High",
];

const validDurations = [
  "5",
  "10",
];

// ------------------------------------
// Middleware
// ------------------------------------

app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  })
);

app.use(express.json({ limit: "10mb" }));

// ------------------------------------
// Authentication Routes
// ------------------------------------

app.use("/api/auth", authRouter);

// ------------------------------------
// Image Upload Configuration
// ------------------------------------

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (_req, file, callback) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (allowedTypes.includes(file.mimetype)) {
      callback(null, true);
    } else {
      callback(
        new Error(
          "Only JPEG, PNG, WEBP, and GIF images are allowed."
        )
      );
    }
  },
});

// ------------------------------------
// 1. Health Check API
// ------------------------------------

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "StudioFlow AI backend is running!",
    app: "StudioFlow AI",
    mode: process.env.APP_MODE || "demo",
    falConfigured: Boolean(FAL_KEY),
    timestamp: new Date().toISOString(),
  });
});

// ------------------------------------
// 2. Prompt Dataset API
// ------------------------------------

app.get("/api/prompts", async (req, res) => {
  try {
    const fileContent = await readFile(
      DATASET_PATH,
      "utf-8"
    );

    const dataset = JSON.parse(fileContent);

    let prompts = dataset.prompts;

    const { category, mode } = req.query;

    if (category) {
      prompts = prompts.filter(
        (item: { category: string }) =>
          item.category.toLowerCase() ===
          String(category).toLowerCase()
      );
    }

    if (mode) {
      prompts = prompts.filter(
        (item: { mode: string }) =>
          item.mode.toLowerCase() ===
          String(mode).toLowerCase()
      );
    }

    res.status(200).json({
      success: true,
      message: "Prompt dataset retrieved successfully.",
      total: prompts.length,
      data: prompts,
    });
  } catch (error) {
    console.error("Dataset error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load prompt dataset.",
    });
  }
});

// ------------------------------------
// 3. Chat API with Image Upload
// ------------------------------------

app.post(
  "/api/chat",
  upload.single("attachment"),
  (req, res) => {
    const {
      prompt,
      mode,
      attachmentName,
    } = req.body;

    if (
      typeof prompt !== "string" ||
      !prompt.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid prompt.",
      });
      return;
    }

    if (!["image", "video"].includes(mode)) {
      res.status(400).json({
        success: false,
        message: "Mode must be either image or video.",
      });
      return;
    }

    let settings = req.body.settings;

    if (typeof settings === "string") {
      try {
        settings = JSON.parse(settings);
      } catch {
        res.status(400).json({
          success: false,
          message: "Generation settings must contain valid JSON.",
        });
        return;
      }
    }

    if (
      !settings ||
      typeof settings !== "object" ||
      Array.isArray(settings)
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide valid generation settings.",
      });
      return;
    }

    const validSettings =
      validAspectRatios.includes(settings.aspectRatio) &&
      validStyles.includes(settings.style) &&
      validQualities.includes(settings.quality) &&
      (
        mode === "image" ||
        validDurations.includes(settings.duration)
      );

    if (!validSettings) {
      res.status(400).json({
        success: false,
        message:
          "Invalid generation settings. Please check your selections.",
      });
      return;
    }

    const generationSettings: GenerationSettings = {
      aspectRatio: settings.aspectRatio,
      style: settings.style,
      quality: settings.quality,
      duration:
        mode === "video"
          ? settings.duration
          : "5",
    };

    const attachment = req.file;

    const assistantMessage =
      `Your ${mode} prompt has been received successfully by the StudioFlow AI backend. ` +
      (
        attachment
          ? `Image "${attachment.originalname}" was uploaded successfully (${(attachment.size / 1024).toFixed(2)} KB). `
          : typeof attachmentName === "string" && attachmentName.trim()
            ? `Attachment "${attachmentName}" was referenced, but no image file was uploaded. `
            : ""
      ) +
      `Selected settings: ${generationSettings.aspectRatio} aspect ratio, ` +
      `${generationSettings.style} style, ` +
      `${generationSettings.quality} quality. ` +
      (
        mode === "video"
          ? `${generationSettings.duration}-second duration. `
          : ""
      ) +
      (
        mode === "video"
          ? "Video generation is planned for Version 2 because video models are not included in the current fal key."
          : "Use the image generation endpoint to create a real AI image."
      );

    res.status(200).json({
      success: true,
      message: "Chat request processed successfully.",

      data: {
        id: randomUUID(),
        role: "assistant",
        content: assistantMessage,
        mode,
        settings: generationSettings,

        attachment: attachment
          ? {
              originalName: attachment.originalname,
              mimeType: attachment.mimetype,
              size: attachment.size,
              uploaded: true,
            }
          : null,

        status: "received",
        createdAt: new Date().toISOString(),
      },
    });
  }
);

// ------------------------------------
// 4. Real AI Image Editing API
// ------------------------------------

app.post(
  "/api/edit-image",
  upload.single("image"),
  async (req, res) => {
    try {
      if (!FAL_KEY) {
        res.status(503).json({
          success: false,
          message:
            "fal API key is not configured. Check your backend .env file.",
        });
        return;
      }

      const { prompt } = req.body;

      if (
        typeof prompt !== "string" ||
        !prompt.trim() ||
        prompt.trim().length > 2000
      ) {
        res.status(400).json({
          success: false,
          message:
            "Please provide an editing instruction between 1 and 2000 characters.",
        });
        return;
      }

      const attachment = req.file;

      if (!attachment) {
        res.status(400).json({
          success: false,
          message: "Please upload an image to edit.",
        });
        return;
      }

      const allowedEditTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
      ];

      if (!allowedEditTypes.includes(attachment.mimetype)) {
        res.status(400).json({
          success: false,
          message:
            "Image editing supports JPEG, PNG, and WEBP files.",
        });
        return;
      }

      console.log("----------------------------------");
      console.log("StudioFlow AI - Image Editing");
      console.log("Model:", IMAGE_EDIT_MODEL);
      console.log("File:", attachment.originalname);
      console.log("Uploading image to fal...");
      console.log("----------------------------------");

      const imageBytes = new Uint8Array(
        attachment.buffer.length
      );

      imageBytes.set(attachment.buffer);

      const imageFile = new File(
        [imageBytes],
        attachment.originalname,
        {
          type: attachment.mimetype,
        }
      );

      const imageUrl = await fal.storage.upload(imageFile);

      console.log("Image uploaded successfully.");
      console.log("Starting AI image editing...");

      const result = await fal.subscribe(
        IMAGE_EDIT_MODEL,
        {
          input: {
            prompt: prompt.trim(),
            image_urls: [imageUrl],
            num_images: 1,
            output_format: "png",
            limit_generations: true,
          },
        }
      );

      const data =
        result.data as unknown as FalImageResult;

      const editedImage = data.images?.[0];

      if (!editedImage?.url) {
        throw new Error(
          "fal did not return an edited image URL."
        );
      }

      console.log("Image editing completed successfully.");
      console.log("Request ID:", result.requestId);

      res.status(200).json({
        success: true,
        message: "Image edited successfully.",

        data: {
          id: randomUUID(),
          model: IMAGE_EDIT_MODEL,
          prompt: prompt.trim(),

          image: {
            url: editedImage.url,
            width: editedImage.width ?? null,
            height: editedImage.height ?? null,
            contentType:
              editedImage.content_type ?? "image/png",
          },

          requestId: result.requestId,
          status: "completed",
          createdAt: new Date().toISOString(),
        },
      });

    } catch (error) {
      console.error("fal image editing error:", error);

      res.status(502).json({
        success: false,
        message:
          "Image editing failed. Check the backend terminal for details.",
      });
    }
  }
);

// ------------------------------------
// 5. Real AI Image Generation API
// ------------------------------------

app.post("/api/generate", async (req, res) => {
  try {
    if (!FAL_KEY) {
      res.status(503).json({
        success: false,
        message:
          "fal API key is not configured. Check your backend .env file.",
      });
      return;
    }

    const {
      prompt,
      model = DEFAULT_IMAGE_MODEL,
      aspectRatio = "1:1",
      style = "Realistic",
    } = req.body ?? {};

    if (
      typeof prompt !== "string" ||
      !prompt.trim() ||
      prompt.trim().length > 2000
    ) {
      res.status(400).json({
        success: false,
        message:
          "Please provide a prompt between 1 and 2000 characters.",
      });
      return;
    }

    if (
      typeof model !== "string" ||
      !APPROVED_IMAGE_MODELS.includes(
        model as typeof APPROVED_IMAGE_MODELS[number]
      )
    ) {
      res.status(400).json({
        success: false,
        message:
          "This image model is not approved for this project.",
      });
      return;
    }

    if (model !== DEFAULT_IMAGE_MODEL) {
      res.status(400).json({
        success: false,
        message:
          "This approved model has not been integrated yet. FLUX Schnell is currently available.",
      });
      return;
    }

    if (
      typeof aspectRatio !== "string" ||
      !Object.prototype.hasOwnProperty.call(
        aspectRatioMap,
        aspectRatio
      )
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid aspect ratio.",
      });
      return;
    }

    if (
      typeof style !== "string" ||
      !validStyles.includes(style)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid image style.",
      });
      return;
    }

    const enhancedPrompt =
      `${prompt.trim()}. Visual style: ${style}.`;

    console.log("----------------------------------");
    console.log("StudioFlow AI - Image Generation");
    console.log("Model:", model);
    console.log("Aspect ratio:", aspectRatio);
    console.log("Starting generation...");
    console.log("----------------------------------");

    const result = await fal.subscribe(model, {
      input: {
        prompt: enhancedPrompt,
        image_size:
          aspectRatioMap[
            aspectRatio as keyof typeof aspectRatioMap
          ],
        num_images: 1,
        output_format: "jpeg",
        enable_safety_checker: true,
      },
    });

    const data =
      result.data as unknown as FalImageResult;

    const generatedImage = data.images?.[0];

    if (!generatedImage?.url) {
      throw new Error(
        "fal did not return a generated image URL."
      );
    }

    console.log("Image generation completed successfully.");
    console.log("Request ID:", result.requestId);

    res.status(200).json({
      success: true,
      message: "Image generated successfully.",

      data: {
        id: randomUUID(),
        model,
        prompt: prompt.trim(),
        enhancedPrompt,
        style,
        aspectRatio,

        image: {
          url: generatedImage.url,
          width: generatedImage.width ?? null,
          height: generatedImage.height ?? null,
          contentType:
            generatedImage.content_type ?? "image/jpeg",
        },

        seed: data.seed ?? null,
        requestId: result.requestId,
        status: "completed",
        createdAt: new Date().toISOString(),
      },
    });

  } catch (error) {
    console.error("fal image generation error:", error);

    res.status(502).json({
      success: false,
      message:
        "Image generation failed. Check the backend terminal for details.",
    });
  }
});

// ------------------------------------
// 6. Upload Error Handler
// ------------------------------------

app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (error instanceof multer.MulterError) {
      const statusCode =
        error.code === "LIMIT_FILE_SIZE" ? 413 : 400;

      res.status(statusCode).json({
        success: false,
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "Image size must not exceed 10 MB."
            : error.message,
      });

      return;
    }

    if (error instanceof Error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });

      return;
    }

    next(error);
  }
);

// ------------------------------------
// 7. Handle Unknown Routes
// ------------------------------------

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

// ------------------------------------
// 8. Start Backend Server
// ------------------------------------

app.listen(PORT, () => {
  console.log("----------------------------------");
  console.log(" StudioFlow AI Backend");
  console.log("----------------------------------");
  console.log(`Server: http://localhost:${PORT}`);
  console.log(`Frontend: ${FRONTEND_URL}`);
  console.log(`Mode: ${process.env.APP_MODE || "demo"}`);
  console.log(`fal configured: ${Boolean(FAL_KEY)}`);
  console.log("----------------------------------");
});
