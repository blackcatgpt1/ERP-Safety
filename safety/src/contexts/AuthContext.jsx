import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import localAuthApi from "../services/localAuthApi";
import passkeyService from "../services/passkeyService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");

  const isAuthenticated = Boolean(user);
  const isSuperAdmin = user?.isSuperAdmin === true;

  // =========================================
  // CHECK SESSION
  // =========================================

  async function checkSession() {

    setLoading(true);
    setSessionError("");

    try {

      const result = await localAuthApi.me();

      setUser(result.user);

    } catch (error) {

      setUser(null);

      if (error.status !== 401) {
        setSessionError(
          "ไม่สามารถตรวจสอบการเข้าสู่ระบบได้"
        );
      }

    } finally {

      setLoading(false);

    }
  }

  useEffect(() => {
    checkSession();
  }, []);

  // =========================================
  // LOGIN
  // =========================================

  async function login(identifier, password) {

    await localAuthApi.login(
      identifier,
      password
    );

    const session = await localAuthApi.me();

    setUser(session.user);
    setSessionError("");

    return session.user;
  }

  // =========================================
  // PASSKEY LOGIN
  // =========================================

  async function loginWithSecurityKey() {

    await passkeyService.loginWithSecurityKey();

    const session = await localAuthApi.me();

    setUser(session.user);
    setSessionError("");

    return session.user;
  }

  // =========================================
  // LOGOUT
  // =========================================

  async function logout() {

    await localAuthApi.logout();

    setUser(null);
    setSessionError("");
  }

  // =========================================
  // GLOBAL PERMISSION
  // =========================================

  function hasPermission(permission) {

    if (!user) return false;

    if (user.isSuperAdmin === true) {
      return true;
    }

    return (
      Array.isArray(user.permissions) &&
      user.permissions.includes(permission)
    );
  }

  // =========================================
  // GLOBAL ROLE
  // =========================================

  function hasRole(roleCode) {

    return (
      user?.roles?.some(
        (role) => role.role_code === roleCode
      ) || false
    );
  }

  // =========================================
  // APPLICATION ACCESS
  // =========================================

  function hasApplicationAccess(appCode) {

    if (!user) return false;

    if (user.isSuperAdmin === true) {
      return true;
    }

    if (!Array.isArray(user.applications)) {
      return false;
    }

    return user.applications.some(
      (app) => app.app_code === appCode
    );
  }

  // =========================================
  // APPLICATION PERMISSION
  // =========================================

  function hasApplicationPermission(
    appCode,
    permission
  ) {

    if (!user) return false;

    if (user.isSuperAdmin === true) {
      return true;
    }

    if (!Array.isArray(user.applications)) {
      return false;
    }

    return user.applications.some(
      (app) =>
        app.app_code === appCode &&
        Array.isArray(app.permissions) &&
        app.permissions.includes(permission)
    );
  }

  // =========================================
  // AUTH CONTEXT PROVIDER
  // =========================================

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionError,
        isAuthenticated,
        isSuperAdmin,

        login,
        loginWithSecurityKey,
        logout,
        checkSession,

        hasPermission,
        hasRole,

        hasApplicationAccess,
        hasApplicationPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// =========================================
// USE AUTH HOOK
// =========================================

export function useAuth() {

  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}

export default AuthContext;