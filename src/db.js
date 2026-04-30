export async function hashPassword(password) {
  const msgBuffer = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export const db = {
  users: JSON.parse(localStorage.getItem('users') || '[]'),
  mood_logs: JSON.parse(localStorage.getItem('mood_logs') || '[]'),
  journals: JSON.parse(localStorage.getItem('journals') || '[]'),
  appointments: JSON.parse(localStorage.getItem('appointments') || '[]'),
  crisis_alerts: JSON.parse(localStorage.getItem('crisis_alerts') || '[]'),
  resources: JSON.parse(localStorage.getItem('resources') || '[]'),
  public_posts: JSON.parse(localStorage.getItem('public_posts') || '[]'),
  payment_records: JSON.parse(localStorage.getItem('payment_records') || '[]')
};

export const saveDb = (col) => localStorage.setItem(col, JSON.stringify(db[col]));

export const authState = {
  currentUser: JSON.parse(localStorage.getItem('currentUser') || 'null'),
  listeners: [],
  onAuthStateChanged(cb) {
    this.listeners.push(cb);
    setTimeout(() => cb(this.currentUser), 0);
  },
  notify() {
    this.listeners.forEach(cb => cb(this.currentUser));
  }
};

export const authAPI = {
  async signIn(email, password) {
    // Note: old users might have plaintext passwords. For this demo we assume all newly registered.
    const hashedPassword = await hashPassword(password);
    let user = db.users.find(u => u.email === email && u.password === hashedPassword);
    
    // For backwards compatibility with any existing mock users that have plaintext password:
    if (!user) user = db.users.find(u => u.email === email && u.password === password);

    if (!user) throw new Error("Invalid credentials. Please register or check your password.");
    if (user.status === 'inactive') throw new Error("Your account has been deactivated. Contact admin.");
    
    authState.currentUser = { uid: user.uid, email: user.email };
    localStorage.setItem('currentUser', JSON.stringify(authState.currentUser));
    authState.notify();
  },
  async register(name, role, email, password) {
    if (db.users.find(u => u.email === email)) throw new Error("Email already registered");
    const hashedPassword = await hashPassword(password);
    const user = { uid: Date.now().toString(), name, role, email, password: hashedPassword, status: 'active', streak_count: 0, badges: [] };
    db.users.push(user);
    saveDb('users');
    authState.currentUser = { uid: user.uid, email: user.email };
    localStorage.setItem('currentUser', JSON.stringify(authState.currentUser));
    authState.notify();
  },
  async signOut() {
    authState.currentUser = null;
    localStorage.removeItem('currentUser');
    authState.notify();
  }
};

export const getUserDoc = (uid) => db.users.find(u => u.uid === uid);
