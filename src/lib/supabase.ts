// Replaces Supabase with standard Fetch calls to our custom Node.js Express & MongoDB backend.

// Registry of auth change listeners
type AuthChangeListener = (event: string, session: any) => void;

function safeJsonParse(val: string | null, keyToClear: string) {
  if (!val || val === 'undefined') {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(keyToClear);
    }
    return null;
  }
  try {
    return JSON.parse(val);
  } catch (e) {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(keyToClear);
    }
    return null;
  }
}

class AuthManager {
  private static listeners: AuthChangeListener[] = [];

  static subscribe(cb: AuthChangeListener) {
    this.listeners.push(cb);
    const session = this.getSession();
    const event = session ? 'SIGNED_IN' : 'SIGNED_OUT';
    cb(event, session);
    return {
      data: {
        subscription: {
          unsubscribe: () => {
            this.listeners = this.listeners.filter(l => l !== cb);
          }
        }
      }
    };
  }

  static trigger(event: string, session: any) {
    this.listeners.forEach(cb => {
      try {
        cb(event, session);
      } catch (err) {
        console.error('Listener err:', err);
      }
    });
  }

  static getSession() {
    if (typeof window === 'undefined') return null;
    const sessionRaw = localStorage.getItem('sistec_session');
    return safeJsonParse(sessionRaw, 'sistec_session');
  }

  static saveSession(session: any, profile?: any) {
    if (typeof window === 'undefined') return;
    if (session) {
      localStorage.setItem('sistec_session', JSON.stringify(session));
      if (profile) {
        localStorage.setItem('sistec_profile', JSON.stringify(profile));
      }
    } else {
      localStorage.removeItem('sistec_session');
      localStorage.removeItem('sistec_profile');
    }
  }

  static getProfile() {
    if (typeof window === 'undefined') return null;
    const profileRaw = localStorage.getItem('sistec_profile');
    return safeJsonParse(profileRaw, 'sistec_profile');
  }
}

// Temporary storage for matching Auth.signUp with profiles.insert
let tempSignupDetails: any = null;

export const supabase = {
  auth: {
    async getSession() {
      const session = AuthManager.getSession();
      return { data: { session }, error: null };
    },

    async signInWithPassword({ email, password }: any) {
      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'Invalid email or password.');
        }

        const session = {
          access_token: data.user.id,
          user: { id: data.user.id, email: data.user.email },
        };

        AuthManager.saveSession(session, data.profile);
        AuthManager.trigger('SIGNED_IN', session);

        return { data: { session, user: session.user }, error: null };
      } catch (error: any) {
        return { data: { session: null, user: null }, error };
      }
    },

    async signUp({ email, password }: any) {
      // Buffer password so that when profile.insert is called next, we can combine them into a single MongoDB register call
      tempSignupDetails = { email, password };
      const tempId = 'temp-' + Math.random().toString(36).substr(2, 9);
      
      return {
        data: {
          user: { id: tempId, email }
        },
        error: null
      };
    },

    async signOut() {
      AuthManager.saveSession(null);
      AuthManager.trigger('SIGNED_OUT', null);
      return { error: null };
    },

    onAuthStateChange(callback: AuthChangeListener) {
      return AuthManager.subscribe(callback);
    }
  },

  from(tableName: string) {
    const session = AuthManager.getSession();
    const userId = session?.user?.id || '';

    let filters: { column: string; value: any }[] = [];

    const builder = {
      select(columns?: string) {
        return builder;
      },
      eq(column: string, value: any) {
        filters.push({ column, value });
        return builder;
      },
      single() {
        return builder.then((res: any) => {
          const item = res.data;
          return { data: Array.isArray(item) ? item[0] : item, error: res.error };
        });
      },
      async insert(values: any[]) {
        try {
          if (tableName === 'profiles') {
            const profileData = values[0];
            const signupPayload = {
              name: profileData.name,
              email: profileData.email,
              role: profileData.role || 'student',
              department: profileData.department,
              password: tempSignupDetails?.password || 'password',
              student_id: profileData.student_id,
              phone: profileData.phone,
            };

            const response = await fetch('/api/auth/register', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(signupPayload),
            });

            const data = await response.json();
            if (!response.ok) {
              throw new Error(data.error || 'Failed to complete registration.');
            }

            const newSession = {
              access_token: data.user.id,
              user: { id: data.user.id, email: data.user.email },
            };

            AuthManager.saveSession(newSession, data.profile);
            AuthManager.trigger('SIGNED_IN', newSession);

            tempSignupDetails = null;
            return { data: [data.profile], error: null };
          }

          // Clean collection endpoint (notes, marketplace, etc)
          const endpointParam = tableName.replace('_', '').toLowerCase();
          const response = await fetch(`/api/${endpointParam}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': userId,
            },
            body: JSON.stringify(values[0]),
          });
          const data = await response.json();
          if (!response.ok) throw new Error(data.error);

          return { data: [data], error: null };
        } catch (error: any) {
          return { data: null, error };
        }
      },
      then(onfulfilled: any) {
        let endpointParam = tableName.replace('_', '').toLowerCase();
        let endpoint = `/api/${endpointParam}`;
        if (tableName === 'profiles') {
          endpoint = '/api/auth/profile';
        }

        const headers: HeadersInit = {
          'Content-Type': 'application/json',
        };
        if (userId) {
          headers['Authorization'] = userId;
        }

        return fetch(endpoint, { method: 'GET', headers })
          .then(async (response) => {
            const data = await response.json();
            if (!response.ok) {
              return onfulfilled({ data: null, error: new Error(data.error || 'Fetch failed') });
            }
            return onfulfilled({ data, error: null });
          })
          .catch((error) => {
            return onfulfilled({ data: null, error });
          });
      }
    };

    return builder as any;
  }
};

export type UserRole = 'student' | 'teacher' | 'hod' | 'admin';

export interface Profile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  student_id?: string;
  phone?: string;
  avatar_url?: string;
  face_data?: string;
}

export interface Attendance {
  id: string;
  student_id: string;
  subject: string;
  department: string;
  date: string;
  status: 'present' | 'absent';
  location?: { lat: number; lng: number };
  face_verified: boolean;
}

export interface Note {
  id: string;
  title: string;
  subject: string;
  department: string;
  file_url: string;
  uploaded_by: string;
  created_at: string;
}

export interface Placement {
  id: string;
  company: string;
  role: string;
  package: string;
  eligibility: string;
  deadline: string;
  link: string;
}

export interface MarketplaceItem {
  id: string;
  item_name: string;
  description: string;
  price: number;
  seller_id: string;
  image_url?: string;
  contact: string;
}

export interface LostFoundItem {
  id: string;
  item_name: string;
  description: string;
  location: string;
  status: 'lost' | 'found';
  contact: string;
  image_url?: string;
}
