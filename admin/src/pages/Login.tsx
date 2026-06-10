import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, Activity, AlertCircle } from 'lucide-react';
import api from '../services/api';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // If user token exists, redirect to dashboard directly
    if (localStorage.getItem('medfind_token')) {
      navigate('/dashboard');
    }
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await api.post('/auth/login', { email, password });
      const { access_token, user } = response.data;
      
      if (user.role !== 'admin') {
        setError('Access denied. Only pharmacy administrators can log in here.');
        setLoading(false);
        return;
      }

      localStorage.setItem('medfind_token', access_token);
      localStorage.setItem('medfind_user', JSON.stringify(user));
      navigate('/dashboard');
    } catch (err: any) {
      setError(
        err.response?.data?.detail || 
        'Failed to log in. Please verify your credentials and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 relative overflow-hidden">
      {/* Background gradients */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] rounded-full bg-emerald-500/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-[350px] h-[350px] rounded-full bg-teal-500/10 blur-[120px] pointer-events-none"></div>

      <div className="w-full max-w-md glass-panel p-8 rounded-2xl shadow-2xl relative z-10">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20 mb-3 text-emerald-400">
            <Activity className="h-8 w-8 animate-pulse" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">MedFind Admin</h1>
          <p className="text-sm text-slate-400 mt-1">Manage pharmacy inventory and availability</p>
        </div>

        {error && (
          <div className="mb-6 flex items-start gap-3 bg-rose-500/10 border border-rose-500/20 p-4 rounded-lg text-rose-300 text-sm">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input
                type="email"
                required
                className="w-full pl-10 pr-4 py-3 rounded-lg glass-input text-sm"
                placeholder="admin@pharmacy.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input
                type="password"
                required
                className="w-full pl-10 pr-4 py-3 rounded-lg glass-input text-sm"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white rounded-lg font-medium text-sm transition-all duration-200 glow-btn hover:shadow-[0_0_20px_rgba(16,185,129,0.3)] disabled:opacity-50 disabled:pointer-events-none mt-2"
          >
            {loading ? 'Logging in...' : 'Sign In to Dashboard'}
          </button>
        </form>
        
        <div className="mt-6 text-center text-xs text-slate-500 border-t border-slate-800 pt-6">
          Use email <code className="text-slate-400 bg-slate-900 px-1 py-0.5 rounded">admin1@medfind.com</code> and password <code className="text-slate-400 bg-slate-900 px-1 py-0.5 rounded">admin123</code> to login.
        </div>
      </div>
    </div>
  );
};

export default Login;
