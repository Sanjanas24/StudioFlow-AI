
import { useMemo, useState } from "react";
import {
  Search,
  Image,
  Video,
  Sparkles,
  Copy,
  WandSparkles,
  Check,
} from "lucide-react";

import type { Prompt, GenerationMode } from "../types/chat";

type PromptLibraryProps = {
  prompts: Prompt[];
  loading: boolean;
  error: string;
  onUsePrompt: (prompt: string, mode: GenerationMode) => void;
};

function PromptLibrary({
  prompts,
  loading,
  error,
  onUsePrompt,
}: PromptLibraryProps) {
  const [search, setSearch] = useState("");
  const [selectedMode, setSelectedMode] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const [copiedPromptId, setCopiedPromptId] = useState<number | null>(
    null
  );

  const categories = useMemo(
    () => [...new Set(prompts.map((item) => item.category))],
    [prompts]
  );

  const filteredPrompts = useMemo(() => {
    return prompts.filter((item) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        item.title.toLowerCase().includes(searchText) ||
        item.prompt.toLowerCase().includes(searchText) ||
        item.tags.some((tag) =>
          tag.toLowerCase().includes(searchText)
        );

      const matchesMode =
        selectedMode === "all" || item.mode === selectedMode;

      const matchesCategory =
        selectedCategory === "all" ||
        item.category === selectedCategory;

      return matchesSearch && matchesMode && matchesCategory;
    });
  }, [prompts, search, selectedMode, selectedCategory]);

  async function handleCopy(promptId: number, prompt: string) {
    try {
      await navigator.clipboard.writeText(prompt);

      setCopiedPromptId(promptId);

      window.setTimeout(() => {
        setCopiedPromptId((currentId) =>
          currentId === promptId ? null : currentId
        );
      }, 2000);
    } catch (error) {
      console.error("Unable to copy prompt:", error);
    }
  }

  return (
    <main className="prompt-library">
      <div className="library-header">
        <div>
          <div className="library-eyebrow">
            <Sparkles size={15} />
            CREATIVE INSPIRATION
          </div>

          <h1>Explore Prompts</h1>

          <p>
            Discover creative ideas and turn them into your next AI creation.
          </p>
        </div>

        <div className="library-count">
          <strong>{prompts.length}</strong>
          <span>Available prompts</span>
        </div>
      </div>

      <div className="library-toolbar">
        <div className="library-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search prompts, styles or keywords..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(event) =>
            setSelectedCategory(event.target.value)
          }
        >
          <option value="all">All categories</option>

          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      <div className="library-filters">
        <button
          className={selectedMode === "all" ? "active" : ""}
          onClick={() => setSelectedMode("all")}
        >
          All prompts
        </button>

        <button
          className={selectedMode === "image" ? "active" : ""}
          onClick={() => setSelectedMode("image")}
        >
          <Image size={15} />
          Images
        </button>

        <button
          className={selectedMode === "video" ? "active" : ""}
          onClick={() => setSelectedMode("video")}
        >
          <Video size={15} />
          Videos
        </button>
      </div>

      {loading ? (
        <div className="library-message">
          Loading prompts from StudioFlow AI...
        </div>
      ) : error ? (
        <div className="library-message error">
          {error}
        </div>
      ) : filteredPrompts.length === 0 ? (
        <div className="library-message">
          No prompts found. Try another search or filter.
        </div>
      ) : (
        <div className="prompt-grid">
          {filteredPrompts.map((item) => (
            <article className="prompt-card" key={item.id}>
              <div className="prompt-card-top">
                <span className="prompt-category">
                  {item.category}
                </span>

                <span className="prompt-mode">
                  {item.mode === "image" ? (
                    <Image size={14} />
                  ) : (
                    <Video size={14} />
                  )}

                  {item.mode}
                </span>
              </div>

              <h3>{item.title}</h3>

              <p className="prompt-description">
                {item.prompt}
              </p>

              <div className="prompt-tags">
                {item.tags.map((tag) => (
                  <span key={tag}>#{tag}</span>
                ))}
              </div>

              <div className="prompt-metadata">
                <span>Style: {item.style}</span>
                <span>{item.aspectRatio}</span>
              </div>

              <div className="prompt-card-actions">
                <button
                  className="use-prompt-button"
                  onClick={() =>
                    onUsePrompt(item.prompt, item.mode)
                  }
                >
                  <WandSparkles size={15} />
                  Use Prompt
                </button>

                <button
                  className="copy-prompt-button"
                  title={
                    copiedPromptId === item.id
                      ? "Copied successfully"
                      : "Copy prompt"
                  }
                  aria-label={
                    copiedPromptId === item.id
                      ? "Copied successfully"
                      : "Copy prompt"
                  }
                  onClick={() =>
                    handleCopy(item.id, item.prompt)
                  }
                >
                  {copiedPromptId === item.id ? (
                    <Check size={18} color="#22c55e" />
                  ) : (
                    <Copy size={18} />
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

export default PromptLibrary;
