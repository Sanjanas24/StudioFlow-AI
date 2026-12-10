
import {
  Sparkles,
  Compass,
  History,
  Layers3,
  MessageSquarePlus,
  Settings,
  PanelLeftClose,
  Trash2,
  MessageSquare,
  Image,
  LogOut,
} from "lucide-react";

import type { Conversation } from "../types/chat";

type SidebarProps = {
  onNewChat: () => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  activeView: "studio" | "explore" | "creations";
  onNavigate: (view: "studio" | "explore" | "creations") => void;
  currentUser: {
    id: string;
    name: string;
    email: string;
  };
  onLogout: () => void;
};

function Sidebar({
  onNewChat,
  conversations,
  activeConversationId,
  onSelectConversation,
  onDeleteConversation,
  activeView,
  onNavigate,
  currentUser,
  onLogout,
}: SidebarProps) {
  const avatarLetter =
    currentUser.name.trim().charAt(0).toUpperCase() || "U";

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="brand">
          <div className="brand-icon">
            <Sparkles size={21} />
          </div>

          <span>
            StudioFlow <strong>AI</strong>
          </span>
        </div>

        <button
          className="icon-button"
          title="Close sidebar"
          type="button"
        >
          <PanelLeftClose size={18} />
        </button>
      </div>

      <div className="sidebar-content">
        <button
          className="new-chat-button"
          onClick={onNewChat}
          type="button"
        >
          <MessageSquarePlus size={18} />
          <span>New Chat</span>
        </button>

        <div className="sidebar-section">
          <p className="sidebar-label">WORKSPACE</p>

          <button
            className={`sidebar-link ${
              activeView === "studio" ? "active" : ""
            }`}
            onClick={() => onNavigate("studio")}
            type="button"
          >
            <Layers3 size={18} />
            <span>AI Studio</span>
          </button>

          <button
            className={`sidebar-link ${
              activeView === "explore" ? "active" : ""
            }`}
            onClick={() => onNavigate("explore")}
            type="button"
          >
            <Compass size={18} />
            <span>Explore</span>
          </button>

          <button
            className={`sidebar-link ${
              activeView === "creations" ? "active" : ""
            }`}
            onClick={() => onNavigate("creations")}
            type="button"
          >
            <Image size={18} />
            <span>My Creations</span>
          </button>
        </div>

        <div className="sidebar-section history-section">
          <div className="sidebar-section-heading">
            <p className="sidebar-label">RECENT CHATS</p>
            <History size={15} />
          </div>

          {conversations.length === 0 ? (
            <p className="empty-history">
              Your conversations will appear here.
            </p>
          ) : (
            <div className="conversation-list">
              {conversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className={`conversation-item ${
                    activeConversationId === conversation.id
                      ? "selected"
                      : ""
                  }`}
                >
                  <button
                    className="conversation-select"
                    onClick={() =>
                      onSelectConversation(conversation.id)
                    }
                    title={conversation.title}
                    type="button"
                  >
                    <MessageSquare size={15} />
                    <span>{conversation.title}</span>
                  </button>

                  <button
                    className="delete-chat-button"
                    title="Delete conversation"
                    onClick={() =>
                      onDeleteConversation(conversation.id)
                    }
                    type="button"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="sidebar-footer">
        <button
          className="sidebar-link"
          type="button"
          onClick={() => onNavigate("studio")}
        >
          <Settings size={18} />
          <span>Settings</span>
        </button>

        <div className="profile-section">
          <div className="profile-avatar">
            {avatarLetter}
          </div>

          <div className="profile-details">
            <strong title={currentUser.name}>
              {currentUser.name}
            </strong>

            <span title={currentUser.email}>
              {currentUser.email}
            </span>
          </div>
        </div>

        <button
          className="sidebar-link logout-button"
          type="button"
          onClick={onLogout}
        >
          <LogOut size={18} />
          <span>Log out</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
