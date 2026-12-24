import { useState } from 'react';
import { LibraryBig, Eye, EyeOff } from 'lucide-react';
import { api } from '../../../utils/api';

export default function Login({ onLogin, onSwitchToSignup, onTryDemo }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      onLogin(user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand"><div className="brand-mark"><LibraryBig size={22} /></div><strong>Lib-Manager</strong></div>
        <p className="eyebrow">WELCOME BACK</p>
        <h1>Sign in to your library</h1>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="you@example.com" /></label>
        <label>Password
          <div className="password-field">
            <input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} required placeholder="Enter your password" />
            <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </label>
        <button className="primary-button login-submit" type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</button>
        <div className="demo-credentials">
          <span><strong>Librarian:</strong> librarian@lib-manager.com / demo123</span>
          <span><strong>Member:</strong> member@lib-manager.com / demo123</span>
        </div>
        <div className="auth-divider"><span>or explore instantly</span></div>
        <div className="demo-actions">
          <button type="button" className="demo-button librarian" onClick={() => onTryDemo('librarian')}>Try Demo as Librarian</button>
          <button type="button" className="demo-button member" onClick={() => onTryDemo('member')}>Try Demo as Member</button>
        </div>
        <p className="auth-switch">New to Lib-Manager? <button type="button" onClick={onSwitchToSignup}>Create an account</button></p>
      </form>
    </main>
  );
}
