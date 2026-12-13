import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { setToast } from "../studioStore";

export function useAuth(onAfterLogin?: () => void) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return localStorage.getItem("rinoshek_auth") === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    api
      .authMe()
      .then((res) => {
        if (res.authenticated) {
          setIsAuthenticated(true);
        } else if (res.authRequired) {
          setIsAuthenticated(false);
        }
      })
      .catch(() => {});
  }, []);

  const handleLoginSuccess = useCallback(
    (displayName = "ShekRino") => {
      setIsAuthenticated(true);
      try {
        localStorage.setItem("rinoshek_auth", "1");
      } catch {
        // ignore
      }
      onAfterLogin?.();
      setToast(`Welcome back, ${displayName}`);
    },
    [onAfterLogin]
  );

  const handleLogout = useCallback(() => {
    api.authLogout().catch(() => {});
    setIsAuthenticated(false);
    try {
      localStorage.removeItem("rinoshek_auth");
    } catch {
      // ignore
    }
    setToast("Signed out");
  }, []);

  return { isAuthenticated, setIsAuthenticated, handleLoginSuccess, handleLogout };
}
