
import { useEffect, useState, type FormEvent } from "react";
import { Sparkles, Wifi, WifiOff } from "lucide-react";

import Sidebar from "./components/Sidebar";
import ChatArea from "./components/ChatArea";
import PromptComposer from "./components/PromptComposer";
import PromptLibrary from "./components/PromptLibrary";
import GenerationWorkspace from "./components/GenerationWorkspace";

import type {
  Message,
  GenerationMode,
  Conversation,
  Prompt,
  GenerationRecord,
  GenerationSettings,
} from "./types/chat";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const STORAGE_KEY = "studioflow_conversations";
const GENERATION_STORAGE_KEY = "studioflow_generation_history";

type AuthUser = {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
};

type AuthMode = "login" | "register";

type AuthResponse = {
  success: boolean;
  message?: string;
  data?: {
    user: AuthUser;
  };
};

type ImageApiResponse = {
  success: boolean;
  message?: string;
  data?: {
    id: string;
    model: string;
    prompt: string;
    image: {
      url: string;
      width?: number | null;
      height?: number | null;
      contentType: string;
    };
    requestId?: string;
    status: string;
    createdAt: string;
  };
};

type GenerateApiResponse = ImageApiResponse & {
  data?: {
    id: string;
    model: string;
    prompt: string;
    enhancedPrompt: string;
    style: string;
    aspectRatio: string;
    image: {
      url: string;
      width?: number | null;
      height?: number | null;
      contentType: string;
    };
    seed: number | null;
    requestId: string;
    status: string;
    createdAt: string;
  };
};

type PromptDraft = {
  id: string;
  prompt: string;
  mode: GenerationMode;
};

type RetryRequest = {
  prompt: string;
  mode: GenerationMode;
  settings: GenerationSettings;
  conversationId: string;
  messageId: string;
};

type AuthCredentials = {
  name?: string;
  email: string;
  password: string;
};

function getUserStorageKey(userId: string, key: string) {
  return `${key}_${userId}`;
}

function readStoredArray<T>(key: string): T[] {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return [];

    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function createImagePreview(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const maxDimension = 640;

  const scale = Math.min(
    1,
    maxDimension / Math.max(bitmap.width, bitmap.height)
  );

  const canvas = document.createElement("canvas");

  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext("2d");

  if (!context) {
    bitmap.close();
    throw new Error("Unable to create image preview.");
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  return canvas.toDataURL("image/jpeg", 0.72);
}

async function readApiResponse<T>(response: Response): Promise<T> {
  try {
    return (await response.json()) as T;
  } catch {
    throw new Error(
      "The server returned an invalid response. Please try again."
    );
  }
}

function getRequestError(error: unknown): string {
  if (error instanceof TypeError) {
    return "Cannot connect to the backend. Make sure the backend server is running, then retry.";
  }

  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

// ------------------------------------
// LOGIN AND REGISTRATION SCREEN
// ------------------------------------

type AuthScreenProps = {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onSubmit: (credentials: AuthCredentials) => void;
  loading: boolean;
  error: string;
  successMessage: string;
};

function AuthScreen({
  mode,
  onModeChange,
  onSubmit,
  loading,
  error,
  successMessage,
}: AuthScreenProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    onSubmit({
      name: name.trim(),
      email: email.trim(),
      password,
    });
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-brand-icon">
            <Sparkles size={24} />
          </div>

          <span>
            StudioFlow <strong>AI</strong>
          </span>
        </div>

        <div className="auth-heading">
          <h1>
            {mode === "login"
              ? "Welcome back"
              : "Create your account"}
          </h1>

          <p>
            {mode === "login"
              ? "Sign in to continue creating with StudioFlow AI."
              : "Join StudioFlow AI and bring your creative ideas to life."}
          </p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "register" && (
            <div className="auth-field">
              <label htmlFor="auth-name">Full name</label>

              <input
                id="auth-name"
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={80}
                autoComplete="name"
                required
                disabled={loading}
              />
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="auth-email">Email address</label>

            <input
              id="auth-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
              disabled={loading}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="auth-password">Password</label>

            <input
              id="auth-password"
              type="password"
              placeholder={
                mode === "register"
                  ? "At least 8 characters"
                  : "Enter your password"
              }
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={
                mode === "register"
                  ? "new-password"
                  : "current-password"
              }
              minLength={mode === "register" ? 8 : undefined}
              maxLength={128}
              required
              disabled={loading}
            />
          </div>

          {successMessage && (
            <div className="auth-success" role="status">
              {successMessage}
            </div>
          )}

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="auth-submit-button"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>

        <div className="auth-switch">
          {mode === "login"
            ? "Don't have an account?"
            : "Already have an account?"}

          <button
            type="button"
            onClick={() =>
              onModeChange(mode === "login" ? "register" : "login")
            }
            disabled={loading}
          >
            {mode === "login" ? "Create account" : "Sign in"}
          </button>
        </div>

        <p className="auth-footer">
          Your creative workspace, powered by StudioFlow AI.
        </p>
      </div>
    </div>
  );
}

// ------------------------------------
// MAIN APPLICATION
// ------------------------------------

function App() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authSuccessMessage, setAuthSuccessMessage] = useState("");

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [generationHistory, setGenerationHistory] =
    useState<GenerationRecord[]>([]);

  const [activeConversationId, setActiveConversationId] =
    useState<string | null>(null);

  const [backendOnline, setBackendOnline] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const [activeView, setActiveView] = useState<
    "studio" | "explore" | "creations"
  >("studio");

  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [promptsLoading, setPromptsLoading] = useState(false);
  const [promptsError, setPromptsError] = useState("");

  const [promptDraft, setPromptDraft] =
    useState<PromptDraft | null>(null);

  const [retryRequest, setRetryRequest] =
    useState<RetryRequest | null>(null);

  const activeConversation = conversations.find(
    (conversation) => conversation.id === activeConversationId
  );

  const messages = activeConversation?.messages ?? [];

  // ------------------------------------
  // LOAD ACCOUNT-SPECIFIC WORKSPACE
  // ------------------------------------

  function loadUserWorkspace(user: AuthUser) {
    const conversationKey = getUserStorageKey(
      user.id,
      STORAGE_KEY
    );

    const generationKey = getUserStorageKey(
      user.id,
      GENERATION_STORAGE_KEY
    );

    setConversations(readStoredArray<Conversation>(conversationKey));
    setGenerationHistory(
      readStoredArray<GenerationRecord>(generationKey)
    );

    setActiveConversationId(null);
    setRetryRequest(null);
    setPromptDraft(null);
    setActiveView("studio");
  }

  function applyAuthenticatedUser(user: AuthUser) {
    loadUserWorkspace(user);
    setAuthUser(user);
    setAuthError("");
    setAuthSuccessMessage("");
  }

  // ------------------------------------
  // RESTORE SESSION ON PAGE REFRESH
  // ------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      try {
        const response = await fetch(`${API_URL}/auth/me`, {
          method: "GET",
          credentials: "include",
        });

        if (!response.ok) {
          if (!cancelled) {
            setAuthUser(null);
          }
          return;
        }

        const result = await readApiResponse<AuthResponse>(response);

        if (result.success && result.data?.user && !cancelled) {
          applyAuthenticatedUser(result.data.user);
        }
      } catch (error) {
        console.error("Session restoration error:", error);

        if (!cancelled) {
          setAuthUser(null);
        }
      } finally {
        if (!cancelled) {
          setAuthReady(true);
        }
      }
    }

    restoreSession();

    return () => {
      cancelled = true;
    };
  }, []);

  // ------------------------------------
  // LOGIN / REGISTRATION
  // ------------------------------------

  async function handleAuthSubmit(credentials: AuthCredentials) {
    if (authLoading) return;

    setAuthLoading(true);
    setAuthError("");
    setAuthSuccessMessage("");

    try {
      const endpoint =
        authMode === "login" ? "login" : "register";

      const response = await fetch(`${API_URL}/auth/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(
          authMode === "register"
            ? credentials
            : {
                email: credentials.email,
                password: credentials.password,
              }
        ),
      });

      const result = await readApiResponse<AuthResponse>(response);

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Authentication failed. Please try again."
        );
      }

      // Registration does NOT log the user in.
      // Return to login and ask for credentials.

      if (authMode === "register") {
        setAuthMode("login");
        setAuthSuccessMessage(
          result.message ||
            "Account created successfully. Please sign in."
        );
        return;
      }

      // Only login can open the dashboard.
      if (!result.data?.user) {
        throw new Error(
          "Login successful, but user details were not returned."
        );
      }

      applyAuthenticatedUser(result.data.user);
      setAuthReady(true);
    } catch (error) {
      setAuthError(getRequestError(error));
    } finally {
      setAuthLoading(false);
    }
  }

  // ------------------------------------
  // LOGOUT
  // ------------------------------------

  async function handleLogout() {
    if (isSending) return;

    try {
      const response = await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });

      const result = await readApiResponse<{
        success: boolean;
        message?: string;
      }>(response);

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to log out.");
      }

      setAuthUser(null);
      setConversations([]);
      setGenerationHistory([]);
      setActiveConversationId(null);
      setPromptDraft(null);
      setRetryRequest(null);
      setActiveView("studio");

      setAuthMode("login");
      setAuthError("");
      setAuthSuccessMessage("");
    } catch (error) {
      console.error("Logout error:", error);

      window.alert(
        `${getRequestError(error)} Please try logging out again.`
      );
    }
  }

  // ------------------------------------
  // SAVE USER-SPECIFIC HISTORY
  // ------------------------------------

  useEffect(() => {
    if (!authUser) return;

    try {
      localStorage.setItem(
        getUserStorageKey(authUser.id, STORAGE_KEY),
        JSON.stringify(conversations)
      );
    } catch (error) {
      console.error("Unable to save conversations:", error);
    }
  }, [conversations, authUser]);

  useEffect(() => {
    if (!authUser) return;

    try {
      localStorage.setItem(
        getUserStorageKey(authUser.id, GENERATION_STORAGE_KEY),
        JSON.stringify(generationHistory)
      );
    } catch (error) {
      console.error("Unable to save generation history:", error);
    }
  }, [generationHistory, authUser]);

  // ------------------------------------
  // CHECK BACKEND CONNECTION
  // ------------------------------------

  useEffect(() => {
    async function checkBackend() {
      try {
        const response = await fetch(`${API_URL}/health`);
        setBackendOnline(response.ok);
      } catch {
        setBackendOnline(false);
      }
    }

    checkBackend();
  }, []);

  // ------------------------------------
  // LOAD PROMPT DATASET
  // ------------------------------------

  useEffect(() => {
    async function fetchPrompts() {
      setPromptsLoading(true);
      setPromptsError("");

      try {
        const response = await fetch(`${API_URL}/prompts`);

        if (!response.ok) {
          throw new Error("Unable to retrieve prompts.");
        }

        const result = await response.json();

        if (!result.success || !Array.isArray(result.data)) {
          throw new Error("Invalid prompt dataset response.");
        }

        setPrompts(result.data);
      } catch (error) {
        setPromptsError(getRequestError(error));
      } finally {
        setPromptsLoading(false);
      }
    }

    fetchPrompts();
  }, []);

  // ------------------------------------
  // CONVERSATION ACTIONS
  // ------------------------------------

  function handleNewChat() {
    if (isSending) return;

    setActiveConversationId(null);
    setPromptDraft(null);
    setRetryRequest(null);
    setActiveView("studio");
  }

  function handleSelectConversation(id: string) {
    if (isSending) return;

    setActiveConversationId(id);
    setRetryRequest(null);
    setActiveView("studio");
  }

  function handleDeleteConversation(id: string) {
    if (isSending) return;

    setConversations((current) =>
      current.filter((conversation) => conversation.id !== id)
    );

    if (activeConversationId === id) {
      setActiveConversationId(null);
      setRetryRequest(null);
    }
  }

  function handleDeleteGeneration(id: string) {
    setGenerationHistory((current) =>
      current.filter((generation) => generation.id !== id)
    );
  }

  function handleUsePrompt(prompt: string, mode: GenerationMode) {
    setPromptDraft({
      id: crypto.randomUUID(),
      prompt,
      mode,
    });

    setRetryRequest(null);
    setActiveView("studio");
  }

  // ------------------------------------
  // IMAGE GENERATION AND EDITING
  // ------------------------------------

  async function handleSend(
    prompt: string,
    file: File | null,
    mode: GenerationMode,
    settings: GenerationSettings,
    retryMessageId?: string
  ) {
    if (!prompt.trim() || isSending) return;

    const isRetry = Boolean(retryMessageId);

    const conversationId = isRetry
      ? retryRequest?.conversationId ??
        activeConversationId ??
        crypto.randomUUID()
      : activeConversationId ?? crypto.randomUUID();

    const generationId = crypto.randomUUID();
    const now = new Date().toISOString();

    const assistantMessageId =
      retryMessageId ?? crypto.randomUUID();

    setIsSending(true);

    if (!isRetry) {
      setRetryRequest(null);
    }

    try {
      let attachmentPreview: string | undefined;

      if (file instanceof File && !isRetry) {
        try {
          attachmentPreview = await createImagePreview(file);
        } catch (error) {
          console.error("Image preview error:", error);
        }
      }

      if (!isRetry) {
        const userMessage: Message = {
          id: crypto.randomUUID(),
          role: "user",
          content: prompt,
          createdAt: now,
          ...(file instanceof File
            ? {
                attachment: {
                  name: file.name,
                  mimeType: file.type,
                  previewDataUrl: attachmentPreview ?? "",
                },
              }
            : {}),
        };

        setConversations((current) => {
          const existing = current.find(
            (conversation) => conversation.id === conversationId
          );

          if (existing) {
            return current.map((conversation) =>
              conversation.id === conversationId
                ? {
                    ...conversation,
                    messages: [...conversation.messages, userMessage],
                    updatedAt: now,
                  }
                : conversation
            );
          }

          const newConversation: Conversation = {
            id: conversationId,
            title:
              prompt.length > 40
                ? `${prompt.slice(0, 40)}...`
                : prompt,
            messages: [userMessage],
            updatedAt: now,
          };

          return [newConversation, ...current];
        });
      } else {
        setConversations((current) =>
          current.map((conversation) =>
            conversation.id === conversationId
              ? {
                  ...conversation,
                  messages: conversation.messages.map((message) =>
                    message.id === assistantMessageId
                      ? {
                          ...message,
                          content: "Retrying your image generation...",
                          generatedImageUrl: undefined,
                          createdAt: now,
                        }
                      : message
                  ),
                  updatedAt: now,
                }
              : conversation
          )
        );
      }

      const newGeneration: GenerationRecord = {
        id: generationId,
        prompt,
        mode,
        settings,
        status: "processing",
        message: file
          ? "Your image editing request is being processed."
          : "Your image generation request is being processed.",
        createdAt: now,
      };

      setGenerationHistory((current) => [
        newGeneration,
        ...current,
      ]);

      setActiveConversationId(conversationId);
      setPromptDraft(null);

      if (mode === "video") {
        throw new Error(
          "Video generation is coming in Version 2. Please select Image mode."
        );
      }

      let generatedImageUrl = "";
      let generatedModel = "";
      let generatedRequestId = "";
      let generatedWidth: number | undefined;
      let generatedHeight: number | undefined;

      // ------------------------------------
      // IMAGE EDITING
      // ------------------------------------

      if (file instanceof File) {
        const formData = new FormData();

        formData.append("image", file);
        formData.append("prompt", prompt.trim());

        const response = await fetch(`${API_URL}/edit-image`, {
          method: "POST",
          body: formData,
        });

        const result =
          await readApiResponse<ImageApiResponse>(response);

        if (
          !response.ok ||
          !result.success ||
          !result.data?.image?.url
        ) {
          throw new Error(
            result.message || "Image editing failed."
          );
        }

        const edited = result.data;

        generatedImageUrl = edited.image.url;
        generatedModel = edited.model;
        generatedRequestId = edited.requestId ?? "";
        generatedWidth = edited.image.width ?? undefined;
        generatedHeight = edited.image.height ?? undefined;
      } else {
        // ------------------------------------
        // TEXT-TO-IMAGE GENERATION
        // ------------------------------------

        const response = await fetch(`${API_URL}/generate`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            prompt,
            model: "fal-ai/flux/schnell",
            aspectRatio: settings.aspectRatio,
            style: settings.style,
          }),
        });

        const result =
          await readApiResponse<GenerateApiResponse>(response);

        if (
          !response.ok ||
          !result.success ||
          !result.data?.image?.url
        ) {
          throw new Error(
            result.message || "Image generation failed."
          );
        }

        const generated = result.data;

        generatedImageUrl = generated.image.url;
        generatedModel = generated.model;
        generatedRequestId = generated.requestId;
        generatedWidth = generated.image.width ?? undefined;
        generatedHeight = generated.image.height ?? undefined;
      }

      // ------------------------------------
      // SUCCESS
      // ------------------------------------

      const successMessage = file
        ? "Your image has been edited successfully."
        : "Your image has been generated successfully.";

      const assistantMessage: Message = {
        id: assistantMessageId,
        role: "assistant",
        content: successMessage,
        createdAt: new Date().toISOString(),
        generatedImageUrl,
      };

      setConversations((current) =>
        current.map((conversation) => {
          if (conversation.id !== conversationId) return conversation;

          if (isRetry) {
            return {
              ...conversation,
              messages: conversation.messages.map((message) =>
                message.id === assistantMessageId
                  ? assistantMessage
                  : message
              ),
              updatedAt: assistantMessage.createdAt,
            };
          }

          return {
            ...conversation,
            messages: [
              ...conversation.messages,
              assistantMessage,
            ],
            updatedAt: assistantMessage.createdAt,
          };
        })
      );

      setGenerationHistory((current) =>
        current.map((generation) =>
          generation.id === generationId
            ? {
                ...generation,
                status: "completed",
                message: successMessage,
                imageUrl: generatedImageUrl,
                model: generatedModel,
                requestId: generatedRequestId,
                width: generatedWidth,
                height: generatedHeight,
              }
            : generation
        )
      );

      setRetryRequest(null);
      setBackendOnline(true);
    } catch (error) {
      const errorMessage = getRequestError(error);

      console.error("Generation/editing request failed:", error);

      if (error instanceof TypeError) {
        setBackendOnline(false);
      }

      if (file === null && mode === "image") {
        setRetryRequest({
          prompt,
          mode,
          settings,
          conversationId,
          messageId: assistantMessageId,
        });
      } else {
        setRetryRequest(null);
      }

      const assistantError: Message = {
        id: assistantMessageId,
        role: "assistant",
        content: `I couldn't ${file ? "edit your image" : "create your image"}. ${errorMessage}`,
        createdAt: new Date().toISOString(),
      };

      setConversations((current) =>
        current.map((conversation) => {
          if (conversation.id !== conversationId) return conversation;

          if (isRetry) {
            return {
              ...conversation,
              messages: conversation.messages.map((message) =>
                message.id === assistantMessageId
                  ? assistantError
                  : message
              ),
              updatedAt: assistantError.createdAt,
            };
          }

          return {
            ...conversation,
            messages: [
              ...conversation.messages,
              assistantError,
            ],
            updatedAt: assistantError.createdAt,
          };
        })
      );

      setGenerationHistory((current) =>
        current.map((generation) =>
          generation.id === generationId
            ? {
                ...generation,
                status: "failed",
                message: errorMessage,
              }
            : generation
        )
      );
    } finally {
      setIsSending(false);
    }
  }

  // ------------------------------------
  // RETRY FAILED TEXT-TO-IMAGE REQUEST
  // ------------------------------------

  function handleRetry() {
    if (!retryRequest || isSending) return;

    handleSend(
      retryRequest.prompt,
      null,
      retryRequest.mode,
      retryRequest.settings,
      retryRequest.messageId
    );
  }

  const showRetryForCurrentChat =
    retryRequest?.conversationId === activeConversationId;

  // ------------------------------------
  // AUTHENTICATION LOADING SCREEN
  // ------------------------------------

  if (!authReady) {
    return (
      <div className="auth-loading-screen">
        <div className="auth-loading-brand">
          <Sparkles size={25} />
          <span>
            StudioFlow <strong>AI</strong>
          </span>
        </div>

        <div className="auth-loading-spinner" />
        <p>Restoring your creative workspace...</p>
      </div>
    );
  }

  // ------------------------------------
  // LOGIN / REGISTER VIEW
  // ------------------------------------

  if (!authUser) {
    return (
      <AuthScreen
        mode={authMode}
        onModeChange={(mode) => {
          setAuthMode(mode);
          setAuthError("");
          setAuthSuccessMessage("");
        }}
        onSubmit={handleAuthSubmit}
        loading={authLoading}
        error={authError}
        successMessage={authSuccessMessage}
      />
    );
  }

  // ------------------------------------
  // AUTHENTICATED STUDIO WORKSPACE
  // ------------------------------------

  return (
    <div className="app-shell">
      <Sidebar
        onNewChat={handleNewChat}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
        activeView={activeView}
        onNavigate={setActiveView}
        currentUser={authUser}
        onLogout={handleLogout}
      />

      <div className="main-panel">
        <header className="topbar">
          <div className="topbar-title">
            <span className="mobile-brand-icon">
              <Sparkles size={18} />
            </span>

            <div>
              <strong>
                {activeView === "studio"
                  ? "AI Studio"
                  : activeView === "explore"
                    ? "Explore Prompts"
                    : "My Creations"}
              </strong>

              <span>Creative workspace</span>
            </div>
          </div>

          <div className="topbar-status">
            <span
              className={`connection-dot ${
                backendOnline ? "online" : ""
              }`}
            />

            {backendOnline ? (
              <>
                <Wifi size={15} />
                <span>Backend connected</span>
              </>
            ) : (
              <>
                <WifiOff size={15} />
                <span>Backend disconnected</span>
              </>
            )}

            <span className="demo-pill">IMAGE AI</span>
          </div>
        </header>

        {activeView === "studio" ? (
          <>
            <ChatArea
              messages={messages}
              retryMessageId={
                showRetryForCurrentChat
                  ? retryRequest?.messageId
                  : null
              }
              retryLabel="Retry image"
              isRetrying={isSending}
              onRetry={handleRetry}
            />

            <PromptComposer
              onSend={handleSend}
              disabled={isSending}
              draft={promptDraft}
            />
          </>
        ) : activeView === "explore" ? (
          <PromptLibrary
            prompts={prompts}
            loading={promptsLoading}
            error={promptsError}
            onUsePrompt={handleUsePrompt}
          />
        ) : (
          <GenerationWorkspace
            generations={generationHistory}
            onDelete={handleDeleteGeneration}
          />
        )}
      </div>
    </div>
  );
}

export default App;
