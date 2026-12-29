import { createContext, useContext, useEffect, useRef, useState } from "react";
import { API_URL } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const redirectingRef = useRef(false);

  useEffect(() => {
    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input?.url || "";
      const isApiCall = url.startsWith("/api/") || (API_URL && url.startsWith(API_URL));
      const isAuthEndpoint = /\/api\/auth\/(login|register|reset|verify)/i.test(url);

      let requestInit = init;
      let sentToken = null;
      const currentToken = localStorage.getItem("token");

      if (isApiCall && !isAuthEndpoint && currentToken) {
        const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
        if (!headers.has("Authorization")) {
          headers.set("Authorization", `Bearer ${currentToken}`);
        }
        const authHeader = headers.get("Authorization") || "";
        if (authHeader.startsWith("Bearer ")) {
          sentToken = authHeader.slice(7).trim();
        }
        requestInit = { ...init, headers };
      }

      const response = await originalFetch(input, requestInit);

      if (
        response.status === 401 &&
        isApiCall &&
        !isAuthEndpoint &&
        sentToken &&
        localStorage.getItem("token") === sentToken &&
        !redirectingRef.current
      ) {
        console.error("401 from:", url);
        redirectingRef.current = true;
        setUser(null);
        setToken(null);
        localStorage.removeItem("user");
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        if (window.location.pathname !== "/login") {
          window.location.assign("/login?expired=1");
        } else {
          redirectingRef.current = false;
        }
      }

      return response;
    };
    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  const login = (userData, accessToken = userData.token) => {
    redirectingRef.current = false;
    const { token: _token, ...profile } = userData;
    setUser(profile);
    localStorage.setItem("user", JSON.stringify(profile));
    if (accessToken) {
      localStorage.setItem("token", accessToken);
    } else {
      localStorage.removeItem("token");
    }
    setToken(accessToken || null);
    localStorage.setItem("role", profile.role);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("role");
  };

  const updateUser = (userData) => {
    setUser(userData);
    if (userData) {
      localStorage.setItem("user", JSON.stringify(userData));
      localStorage.setItem("role", userData.role);
    } else {
      localStorage.removeItem("user");
      localStorage.removeItem("role");
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, setUser: updateUser, token, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
