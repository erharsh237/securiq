import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, getSupabaseClient, isSupabaseConfigured } from '../lib/appApi';

const AppAuthContext = createContext(null);
const ACTIVE_ORG_KEY = 'securiq-active-org';

export function AppAuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [organizations, setOrganizations] = useState([]);
  const [activeOrgId, setActiveOrgId] = useState(() => {
    try {
      return window.localStorage.getItem(ACTIVE_ORG_KEY);
    } catch {
      return null;
    }
  });

  const supabase = getSupabaseClient();

  const refreshOrganizations = async (tokenOverride) => {
    const token = tokenOverride ?? session?.access_token ?? null;
    if (!token) {
      setOrganizations([]);
      return;
    }
    try {
      const resp = await apiRequest('/api/organizations', { token });
      const mapped = (resp.organizations || [])
        .filter((m) => Boolean(m.organizations))
        .map((m) => ({
          ...m.organizations,
          role: m.role,
        }));
      setOrganizations(mapped);
      if (mapped.length > 0 && !mapped.some((o) => o.id === activeOrgId)) {
        setActiveOrgId(mapped[0].id);
        try {
          window.localStorage.setItem(ACTIVE_ORG_KEY, mapped[0].id);
        } catch {
          // Ignore storage error
        }
      }
    } catch {
      // Backend may be offline
    }
  };

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
      if (data.session?.access_token) {
        refreshOrganizations(data.session.access_token);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.access_token) {
        refreshOrganizations(nextSession.access_token);
      } else {
        setOrganizations([]);
      }
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  const selectOrg = (orgId) => {
    setActiveOrgId(orgId);
    try {
      window.localStorage.setItem(ACTIVE_ORG_KEY, orgId);
    } catch {
      // Ignore storage error
    }
  };

  const createOrganization = async (name) => {
    const resp = await apiRequest('/api/organizations', {
      method: 'POST',
      token: session?.access_token,
      body: { name },
    });
    const created = { ...resp.organization, role: 'owner' };
    setOrganizations((prev) => [...prev, created]);
    selectOrg(created.id);
    return created;
  };

  const signInWithOAuth = async (provider) => {
    if (!supabase) {
      throw new Error('Supabase Auth is not configured in .env.');
    }
    await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/connect`,
      },
    });
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setOrganizations([]);
  };

  const activeOrg =
    organizations.find((o) => o.id === activeOrgId) || organizations[0] || null;

  return (
    <AppAuthContext.Provider
      value={{
        user: session?.user ?? null,
        session,
        accessToken: session?.access_token ?? null,
        loading,
        organizations,
        activeOrg,
        selectOrg,
        refreshOrganizations: () => refreshOrganizations(),
        createOrganization,
        signInWithOAuth,
        signOut,
        supabaseConfigured: isSupabaseConfigured,
      }}
    >
      {children}
    </AppAuthContext.Provider>
  );
}

export function useAppAuth() {
  const ctx = useContext(AppAuthContext);
  if (!ctx) {
    throw new Error('useAppAuth must be used inside AppAuthProvider.');
  }
  return ctx;
}
