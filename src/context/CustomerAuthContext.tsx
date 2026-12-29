import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  getCustomerSession,
  loginCustomerAccount,
  logoutCustomerAccount,
  registerCustomerAccount,
  updateCustomerProfile,
  type CustomerProfile,
} from '../services/customerService';

interface CustomerAuthContextValue {
  customer: CustomerProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<CustomerProfile>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    companyName?: string;
  }) => Promise<CustomerProfile>;
  logout: () => Promise<void>;
  updateProfile: (patch: {
    name?: string;
    phone?: string;
    companyName?: string;
  }) => Promise<CustomerProfile>;
  refreshSession: () => Promise<void>;
}

const CustomerAuthContext = createContext<CustomerAuthContextValue | null>(null);

export function CustomerAuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const res = await getCustomerSession();
      setCustomer(res.authenticated ? res.customer : null);
    } catch {
      setCustomer(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await loginCustomerAccount({ email, password });
    setCustomer(res.customer);
    return res.customer;
  }, []);

  const register = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      phone?: string;
      companyName?: string;
    }) => {
      const res = await registerCustomerAccount(input);
      setCustomer(res.customer);
      return res.customer;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await logoutCustomerAccount();
    } finally {
      setCustomer(null);
    }
  }, []);

  const updateProfile = useCallback(
    async (patch: { name?: string; phone?: string; companyName?: string }) => {
      const res = await updateCustomerProfile(patch);
      setCustomer(res.customer);
      return res.customer;
    },
    []
  );

  const value = useMemo<CustomerAuthContextValue>(
    () => ({
      customer,
      loading,
      login,
      register,
      logout,
      updateProfile,
      refreshSession,
    }),
    [customer, loading, login, register, logout, updateProfile, refreshSession]
  );

  return (
    <CustomerAuthContext.Provider value={value}>
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth(): CustomerAuthContextValue {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) {
    throw new Error('useCustomerAuth must be used inside a CustomerAuthProvider');
  }
  return ctx;
}
