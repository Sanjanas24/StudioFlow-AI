
import { useState } from "react";
import {
  Bot,
  Sparkles,
  User,
  Image as ImageIcon,
  Download,
  LoaderCircle,
  RotateCcw,
} from "lucide-react";

import type { Message } from "../types/chat";

type ChatAreaProps = {
  messages: Message[];
  retryMessageId?: string | null;
  retryLabel?: string;
  isRetrying?: boolean;
  onRetry?: () => void;
};

function createFileName(prompt: string) {
  const safeName = prompt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);

  return `studioflow-${safeName || "generated-image"}.jpg`;
}

export default function ChatArea({
  messages,
  retryMessageId,
  retryLabel = "Retry image",
  isRetrying = false,
  onRetry,
}: ChatAreaProps) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadErrorId, setDownloadErrorId] = useState<string | null>(null);

  async function handleDownload(
    messageId: string,
    imageUrl: string,
    prompt: string
  ) {
    try {
      setDownloadingId(messageId);
      setDownloadErrorId(null);

      const response = await fetch(imageUrl);

      if (!response.ok) {
        throw new Error("Image download failed.");
      }

      const imageBlob = await response.blob();
      const objectUrl = URL.createObjectURL(imageBlob);
      const link = document.createElement("a");

      link.href = objectUrl;
      link.download = createFileName(prompt);

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      console.error("Unable to download generated image:", error);
      setDownloadErrorId(messageId);
    } finally {
      setDownloadingId(null);
    }
  }

  if (messages.length === 0) {
    return (
      <main className="chat-area">
        <div className="welcome-content">
          <div className="welcome-icon">
            <Sparkles size={30} />
          </div>

          <p className="eyebrow">YOUR CREATIVE AI WORKSPACE</p>

          <h1>
            Imagine it.
            <br />
            <span>Create it.</span>
          </h1>

          <p className="welcome-description">
            Turn your ideas into visual experiences. Describe what you
            want to create and let your creative workflow begin.
          </p>

          <div className="suggestion-grid">
            <div className="suggestion-card">
              <span className="suggestion-icon purple">
                <Sparkles size={19} />
              </span>
              <strong>Dream up an image</strong>
              <p>Create visuals from a simple text description.</p>
            </div>

            <div className="suggestion-card">
              <span className="suggestion-icon blue">
                <Bot size={19} />
              </span>
              <strong>Bring ideas to life</strong>
              <p>Explore concepts for creative video projects.</p>
            </div>

            <div className="suggestion-card">
              <span className="suggestion-icon pink">
                <User size={19} />
              </span>
              <strong>Shape your vision</strong>
              <p>Refine your prompts and creative direction.</p>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="chat-area conversation-area">
      <div className="conversation-list">
        {messages.map((message) => {
          const showRetry =
            message.role === "assistant" &&
            message.id === retryMessageId &&
            Boolean(onRetry);

          return (
            <div
              className={`message-row ${message.role}`}
              key={message.id}
            >
              <div className={`message-avatar ${message.role}`}>
                {message.role === "user" ? (
                  <User size={17} />
                ) : (
                  <Sparkles size={17} />
                )}
              </div>

              <div className="message-content">
                <span className="message-author">
                  {message.role === "user" ? "You" : "StudioFlow AI"}
                </span>

                <p>{message.content}</p>

                {message.attachment?.previewDataUrl && (
                  <div className="chat-attachment">
                    <img
                      src={message.attachment.previewDataUrl}
                      alt={`Uploaded image: ${message.attachment.name}`}
                      className="chat-attachment-image"
                    />

                    <div className="chat-attachment-info">
                      <ImageIcon size={14} />
                      <span>{message.attachment.name}</span>
                    </div>
                  </div>
                )}

                {message.generatedImageUrl && (
                  <div className="chat-generated-image">
                    <img
                      src={message.generatedImageUrl}
                      alt="AI-generated result"
                      loading="lazy"
                    />

                    <div className="generated-image-actions">
                      <a
                        href={message.generatedImageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="generated-image-link"
                      >
                        <ImageIcon size={15} />
                        Open generated image
                      </a>

                      <button
                        type="button"
                        className="generated-image-download"
                        onClick={() =>
                          handleDownload(
                            message.id,
                            message.generatedImageUrl!,
                            message.content
                          )
                        }
                        disabled={downloadingId === message.id}
                      >
                        {downloadingId === message.id ? (
                          <LoaderCircle
                            size={15}
                            className="download-spinner"
                          />
                        ) : (
                          <Download size={15} />
                        )}

                        {downloadingId === message.id
                          ? "Downloading..."
                          : "Download"}
                      </button>
                    </div>

                    {downloadErrorId === message.id && (
                      <p className="download-error">
                        Download failed. Try opening the image and saving it
                        from your browser.
                      </p>
                    )}
                  </div>
                )}

                {showRetry && (
                  <div className="chat-retry-actions">
                    <button
                      type="button"
                      className="chat-retry-button"
                      onClick={onRetry}
                      disabled={isRetrying}
                    >
                      {isRetrying ? (
                        <LoaderCircle
                          size={15}
                          className="download-spinner"
                        />
                      ) : (
                        <RotateCcw size={15} />
                      )}

                      {isRetrying ? "Retrying..." : retryLabel}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
