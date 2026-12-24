import { useState } from 'react';
import { Eye, EyeOff, LibraryBig } from 'lucide-react';
import { api } from '../../../utils/api';

export default function Signup({ onSignup, onSwitchToLogin, onTryDemo }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('member');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, role })
      });
      onSignup(user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="login-brand"><div className="brand-mark"><LibraryBig size={22} /></div><strong>Lib-Manager</strong></div>
        <p className="eyebrow">CREATE YOUR ACCOUNT</p>
        <h1>Join the library</h1>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} placeholder="Your name" /></label>
        <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="you@example.com" /></label>
        <label>Password
          <div className="password-field">
            <input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} placeholder="At least 6 characters" />
            <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </label>
        <div className="role-options">
          <button type="button" className={role === 'member' ? 'active' : ''} onClick={() => setRole('member')}>Member</button>
          <button type="button" className={role === 'librarian' ? 'active' : ''} onClick={() => setRole('librarian')}>Librarian</button>
        </div>
        <button className="primary-button login-submit" type="submit" disabled={loading}>{loading ? 'Creating account...' : 'Create account'}</button>
        <div className="auth-divider"><span>or explore instantly</span></div>
        <div className="demo-actions">
          <button type="button" className="demo-button librarian" onClick={() => onTryDemo('librarian')}>Try Demo as Librarian</button>
          <button type="button" className="demo-button member" onClick={() => onTryDemo('member')}>Try Demo as Member</button>
        </div>
        <p className="auth-switch">Already have an account? <button type="button" onClick={onSwitchToLogin}>Sign in</button></p>
      </form>
    </main>
  );
}
