/**
 * CYPHER AGENT HUD - GLOBAL CONFIGURATION
 */

export const CONFIG = {
  apiBaseUrl: "http://localhost:8000",
  wsBaseUrl: "ws://localhost:8000/ws",
  endpoints: {
    health: "/",
    register: "/auth/register",
    login: "/auth/login",
    conversations: "/conversations/",
    messages: (id) => `/conversations/${id}/messages`,
  },
  storage: {
    token: "cypher_jwt_token",
    user: "cypher_user",
    theme: "cypher_theme",
    sfxMuted: "cypher_sfx_muted",
    voiceMuted: "cypher_voice_muted",
  },
};
