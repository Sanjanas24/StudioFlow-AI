
import { useEffect, useRef, useState } from "react";
import {
  Image,
  Paperclip,
  Send,
  Video,
  X,
  SlidersHorizontal,
  FileImage,
  WandSparkles,
} from "lucide-react";

import type {
  GenerationMode,
  GenerationSettings,
} from "../types/chat";

import {
  DEFAULT_GENERATION_SETTINGS,
} from "../types/chat";

import GenerationSettingsPanel from "./GenerationSettings";

type PromptComposerProps = {
  onSend: (
    prompt: string,
    file: File | null,
    mode: GenerationMode,
    settings: GenerationSettings
  ) => void | Promise<void>;

  disabled?: boolean;

  draft?: {
    id: string;
    prompt: string;
    mode: GenerationMode;
  } | null;
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function PromptComposer({
  onSend,
  disabled = false,
  draft,
}: PromptComposerProps) {
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState<GenerationMode>("image");
  const [file, setFile] = useState<File | null>(null);

  const [filePreviewUrl, setFilePreviewUrl] = useState("");
  const [fileError, setFileError] = useState("");

  const [settings, setSettings] =
    useState<GenerationSettings>({
      ...DEFAULT_GENERATION_SETTINGS,
    });

  const [showSettings, setShowSettings] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Create and clean up temporary image preview URL.
  useEffect(() => {
    if (!file) {
      setFilePreviewUrl("");
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setFilePreviewUrl(previewUrl);

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [file]);

  // Fill composer when a prompt is selected from Explore.
  useEffect(() => {
    if (draft) {
      setPrompt(draft.prompt);
      setMode(draft.mode);
      setFile(null);
      setFileError("");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }, [draft]);

  // Handle image selection and validation.
  function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const selectedFile = event.target.files?.[0];

    setFileError("");

    if (!selectedFile) {
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(selectedFile.type)) {
      setFile(null);
      event.target.value = "";

      setFileError(
        "Unsupported image format. Please use JPG, PNG or WEBP."
      );
      return;
    }

    const maxFileSize = 10 * 1024 * 1024;

    if (selectedFile.size > maxFileSize) {
      setFile(null);
      event.target.value = "";

      setFileError(
        "Image size must not exceed 10 MB."
      );
      return;
    }

    setFile(selectedFile);
  }

  // Remove the selected image.
  function removeFile() {
    setFile(null);
    setFileError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  // Submit prompt and optional image.
  function handleSubmit() {
    const trimmedPrompt = prompt.trim();

    if (!trimmedPrompt || disabled) {
      return;
    }

    void onSend(
      trimmedPrompt,
      file,
      mode,
      settings
    );

    setPrompt("");
    setFile(null);
    setFileError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  // Enter submits; Shift + Enter creates a new line.
  function handleKeyDown(
    event: React.KeyboardEvent<HTMLTextAreaElement>
  ) {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();
      handleSubmit();
    }
  }

  return (
    <div className="composer-wrapper">
      <div className="composer">

        {/* Image and video mode selection */}
        <div className="composer-mode-switch">
          <button
            className={`mode-button ${
              mode === "image" ? "selected" : ""
            }`}
            onClick={() => setMode("image")}
            type="button"
            disabled={disabled}
          >
            <Image size={16} />
            <span>Image</span>
          </button>

          <button
            className={`mode-button ${
              mode === "video" ? "selected" : ""
            }`}
            onClick={() => setMode("video")}
            type="button"
            disabled={disabled}
          >
            <Video size={16} />
            <span>Video</span>
          </button>
        </div>

        {/* Prompt input */}
        <textarea
          value={prompt}
          onChange={(event) =>
            setPrompt(event.target.value)
          }
          onKeyDown={handleKeyDown}
          placeholder={
            mode === "video"
              ? "Describe the video you want to create..."
              : file
                ? "Describe how you want to edit this image..."
                : "Describe the image you want to create..."
          }
          rows={3}
          disabled={disabled}
          maxLength={2000}
        />

        {/* Image thumbnail and file information */}
        {file && (
          <div className="composer-image-preview">
            {filePreviewUrl ? (
              <img
                src={filePreviewUrl}
                alt={`Preview of ${file.name}`}
                className="composer-image-thumbnail"
              />
            ) : (
              <div className="composer-image-placeholder">
                <FileImage size={24} />
              </div>
            )}

            <div className="composer-image-details">
              <strong>{file.name}</strong>

              <span>
                {file.type.split("/")[1]?.toUpperCase()} ·{" "}
                {formatFileSize(file.size)}
              </span>

              <span className="upload-ready-label">
                <WandSparkles size={12} />
                Image ready to edit
              </span>
            </div>

            <button
              type="button"
              className="remove-composer-image"
              onClick={removeFile}
              title="Remove image"
              disabled={disabled}
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* File validation error */}
        {fileError && (
          <div
            className="composer-file-error"
            role="alert"
          >
            {fileError}
          </div>
        )}

        {/* Generation settings toggle */}
        <div className="composer-settings-toggle">
          <button
            type="button"
            className={`tool-button ${
              showSettings ? "settings-active" : ""
            }`}
            onClick={() =>
              setShowSettings((current) => !current)
            }
            disabled={disabled}
          >
            <SlidersHorizontal size={17} />

            <span>
              {showSettings
                ? "Hide settings"
                : "Generation settings"}
            </span>
          </button>
        </div>

        {/* Generation settings panel */}
        {showSettings && (
          <GenerationSettingsPanel
            mode={mode}
            settings={settings}
            onChange={setSettings}
          />
        )}

        {/* Composer actions */}
        <div className="composer-actions">
          <div className="composer-tools">
            <button
              className="tool-button"
              type="button"
              onClick={() =>
                fileInputRef.current?.click()
              }
              title="Attach image for editing"
              disabled={disabled || mode === "video"}
            >
              <Paperclip size={17} />
              <span>Attach image</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={handleFileChange}
              disabled={disabled || mode === "video"}
            />
          </div>

          <button
            className="send-button"
            type="button"
            onClick={handleSubmit}
            disabled={!prompt.trim() || disabled}
            title={
              file
                ? "Edit uploaded image"
                : "Generate image"
            }
          >
            <Send size={17} />

            <span>
              {disabled
                ? "Processing..."
                : file
                  ? "Edit Image"
                  : "Generate"}
            </span>
          </button>
        </div>
      </div>

      {/* Product capability disclaimer */}
      <p className="composer-disclaimer">
        Create images with fal.ai or upload an image to edit
        it using AI. Video generation is planned for Version 2.
      </p>
    </div>
  );
}

export default PromptComposer;
