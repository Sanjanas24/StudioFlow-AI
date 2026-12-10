
import { useMemo, useState } from "react";

import {
  Image,
  Video,
  Sparkles,
  Clock3,
  AlertCircle,
  LoaderCircle,
  Trash2,
  Layers3,
  Settings2,
  Monitor,
  Palette,
  Gauge,
  Timer,
  CheckCircle2,
  Download,
} from "lucide-react";

import type { GenerationRecord } from "../types/chat";

type GenerationWorkspaceProps = {
  generations: GenerationRecord[];
  onDelete: (id: string) => void;
};

type FilterMode = "all" | "image" | "video";

function createFileName(prompt: string) {
  const safeName = prompt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);

  return `studioflow-${safeName || "generated-image"}.jpg`;
}

function GenerationWorkspace({
  generations,
  onDelete,
}: GenerationWorkspaceProps) {
  const [selectedFilter, setSelectedFilter] =
    useState<FilterMode>("all");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadErrorId, setDownloadErrorId] = useState<string | null>(null);

  const filteredGenerations = useMemo(() => {
    if (selectedFilter === "all") return generations;

    return generations.filter(
      (item) => item.mode === selectedFilter
    );
  }, [generations, selectedFilter]);

  const totalRequests = generations.length;

  const completedRequests = generations.filter(
    (item) => item.status === "completed"
  ).length;

  function formatDate(dateString: string) {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  async function handleDownload(item: GenerationRecord) {
    if (!item.imageUrl) return;

    try {
      setDownloadingId(item.id);
      setDownloadErrorId(null);

      const response = await fetch(item.imageUrl);

      if (!response.ok) {
        throw new Error("Image download failed.");
      }

      const imageBlob = await response.blob();
      const objectUrl = URL.createObjectURL(imageBlob);
      const link = document.createElement("a");

      link.href = objectUrl;
      link.download = createFileName(item.prompt);
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      console.error("Unable to download generated image:", error);
      setDownloadErrorId(item.id);
    } finally {
      setDownloadingId(null);
    }
  }

  function getStatusDetails(status: GenerationRecord["status"]) {
    switch (status) {
      case "processing":
        return {
          label: "Processing",
          className: "processing",
          icon: <LoaderCircle size={14} />,
        };

      case "completed":
        return {
          label: "Completed",
          className: "completed",
          icon: <CheckCircle2 size={14} />,
        };

      case "demo":
        return {
          label: "Demo mode",
          className: "demo",
          icon: <Sparkles size={14} />,
        };

      case "failed":
        return {
          label: "Failed",
          className: "failed",
          icon: <AlertCircle size={14} />,
        };
    }
  }

  return (
    <main className="generation-workspace">
      <div className="generation-header">
        <div>
          <div className="generation-eyebrow">
            <Sparkles size={15} />
            CREATION WORKSPACE
          </div>

          <h1>My Creations</h1>

          <p>
            View and manage all your AI-generated creations.
          </p>
        </div>

        <span className="generation-status completed">
          <CheckCircle2 size={15} />
          AI generation enabled
        </span>
      </div>

      <div className="generation-stats">
        <div className="generation-stat-card">
          <div className="stat-icon">
            <Layers3 size={20} />
          </div>

          <div>
            <strong>{totalRequests}</strong>
            <span>Total requests</span>
          </div>
        </div>

        <div className="generation-stat-card">
          <div className="stat-icon">
            <Sparkles size={20} />
          </div>

          <div>
            <strong>{completedRequests}</strong>
            <span>Completed generations</span>
          </div>
        </div>
      </div>

      <section className="generation-history">
        <div className="generation-history-header">
          <div>
            <h2>Generation History</h2>
            <p>Your previous generation requests</p>
          </div>

          <div className="generation-filters">
            <button
              type="button"
              className={selectedFilter === "all" ? "active" : ""}
              onClick={() => setSelectedFilter("all")}
            >
              All
            </button>

            <button
              type="button"
              className={selectedFilter === "image" ? "active" : ""}
              onClick={() => setSelectedFilter("image")}
            >
              <Image size={14} />
              Images
            </button>

            <button
              type="button"
              className={selectedFilter === "video" ? "active" : ""}
              onClick={() => setSelectedFilter("video")}
            >
              <Video size={14} />
              Videos
            </button>
          </div>
        </div>

        {filteredGenerations.length === 0 ? (
          <div className="generation-empty">
            <div className="generation-empty-icon">
              <Sparkles size={32} />
            </div>

            <h2>
              {generations.length === 0
                ? "No creations yet"
                : "No matching requests"}
            </h2>

            <p>
              {generations.length === 0
                ? "Your AI-generated creations will appear here when you create something in AI Studio."
                : "Try selecting another filter to view your requests."}
            </p>
          </div>
        ) : (
          <div className="generation-list">
            {filteredGenerations.map((item) => {
              const status = getStatusDetails(item.status);
              const settings = item.settings;

              return (
                <article
                  className="generation-card"
                  key={item.id}
                >
                  <div className="generation-card-icon">
                    {item.mode === "image" ? (
                      <Image size={23} />
                    ) : (
                      <Video size={23} />
                    )}
                  </div>

                  <div className="generation-card-content">
                    <div className="generation-card-title">
                      <h3>{item.prompt}</h3>

                      <span
                        className={`generation-status ${status.className}`}
                      >
                        {status.icon}
                        {status.label}
                      </span>
                    </div>

                    <div className="generation-card-meta">
                      <span>
                        {item.mode === "image" ? "Image" : "Video"}
                      </span>

                      <span className="generation-meta-divider">
                        •
                      </span>

                      <span>
                        <Clock3 size={13} />
                        {formatDate(item.createdAt)}
                      </span>
                    </div>

                    {item.imageUrl && (
                      <div className="creation-image-preview">
                        <a
                          href={item.imageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <img
                            src={item.imageUrl}
                            alt={`Generated image: ${item.prompt}`}
                            loading="lazy"
                          />
                        </a>

                        <div className="creation-image-details">
                          <div>
                            <Image size={14} />
                            <span>
                              {item.width && item.height
                                ? `${item.width} × ${item.height}`
                                : "Generated image"}
                            </span>
                          </div>

                          {item.status === "completed" && (
                            <button
                              type="button"
                              className="generated-image-download"
                              onClick={() => handleDownload(item)}
                              disabled={downloadingId === item.id}
                            >
                              {downloadingId === item.id ? (
                                <LoaderCircle
                                  size={15}
                                  className="download-spinner"
                                />
                              ) : (
                                <Download size={15} />
                              )}
                              {downloadingId === item.id
                                ? "Downloading..."
                                : "Download"}
                            </button>
                          )}
                        </div>

                        {downloadErrorId === item.id && (
                          <p className="download-error">
                            Download failed. Open the image and save it
                            from your browser instead.
                          </p>
                        )}
                      </div>
                    )}

                    {settings ? (
                      <div className="generation-settings-display">
                        <div className="generation-settings-title">
                          <Settings2 size={15} />
                          <span>Generation Settings</span>
                        </div>

                        <div className="generation-settings-grid">
                          <div className="generation-setting-item">
                            <Monitor size={15} />
                            <div>
                              <span>Aspect Ratio</span>
                              <strong>{settings.aspectRatio}</strong>
                            </div>
                          </div>

                          <div className="generation-setting-item">
                            <Palette size={15} />
                            <div>
                              <span>Visual Style</span>
                              <strong>{settings.style}</strong>
                            </div>
                          </div>

                          <div className="generation-setting-item">
                            <Gauge size={15} />
                            <div>
                              <span>Quality</span>
                              <strong>{settings.quality}</strong>
                            </div>
                          </div>

                          {item.mode === "video" && (
                            <div className="generation-setting-item">
                              <Timer size={15} />
                              <div>
                                <span>Duration</span>
                                <strong>
                                  {settings.duration} seconds
                                </strong>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="generation-settings-unavailable">
                        Settings are unavailable for this older request.
                      </p>
                    )}

                    {item.model && (
                      <p className="generation-card-message">
                        Model: {item.model}
                      </p>
                    )}

                    <p className="generation-card-message">
                      {item.message}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="generation-delete-button"
                    title="Delete request"
                    aria-label="Delete generation request"
                    onClick={() => onDelete(item.id)}
                  >
                    <Trash2 size={17} />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default GenerationWorkspace;
