import React, { useState } from 'react';
import { Mail, Lock, User, Film, AlertCircle, ArrowRight, ShieldCheck, HelpCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';

interface AuthScreenProps {
  onSuccess: () => void;
  onNavigateHome: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onSuccess, onNavigateHome }) => {
  const { loginWithGoogle, loginWithEmail, error: authError } = useAuth() as any;

  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [forgotPasswordMode, setForgotPasswordMode] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleCredentialAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessMessage(null);
    setLoading(true);

    try {
      if (activeTab === 'register') {
        await loginWithEmail(email, password, name, true);
        setSuccessMessage("Account created successfully! Welcome to AnimeVerse.");
      } else {
        await loginWithEmail(email, password);
        setSuccessMessage("Welcome back! Redirecting you into our catalog...");
      }
      setTimeout(() => {
        onSuccess();
      }, 1500);
    } catch (err: any) {
      setLocalError(err.message || "Failed credentials authentication.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!email) {
      setLocalError("Please enter your registered email address first.");
      return;
    }
    setSuccessMessage(`Password recovery link has been simulated & dispatched to ${email}. Check your inbox!`);
    setTimeout(() => {
      setForgotPasswordMode(false);
      setSuccessMessage(null);
    }, 4500);
  };

  const handleGoogleClick = async () => {
    setLocalError(null);
    setLoading(true);
    try {
      await loginWithGoogle();
      onSuccess();
    } catch (err: any) {
      setLocalError(err.message || "Google Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  // Quick select sandbox helper fields
  const handleQuickSandboxAccess = async (isAdmin: boolean) => {
    setLoading(true);
    const mockEmail = isAdmin ? 'sumansahushankar@gmail.com' : 'otaku-fan@gmail.com';
    const mockPass = 'pass123';
    const mockName = isAdmin ? 'Suman Shankar (Admin)' : 'Otaku Fan (Member)';
    try {
      await loginWithEmail(mockEmail, mockPass, mockName, true);
      onSuccess();
    } catch (e) {
      // If already registered, login
      try {
        await loginWithEmail(mockEmail, mockPass);
        onSuccess();
      } catch (err: any) {
        setLocalError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans text-white">
      <div className="max-w-md w-full glass-panel border border-white/10 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        
        {/* Background Decorative Glow */}
        <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-anime-accent/25 blur-3xl" />
        <div className="absolute -bottom-12 -left-12 w-32 h-32 rounded-full bg-anime-pink/20 blur-3xl" />

        {/* Brand Banner */}
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-anime-accent to-anime-pink flex items-center justify-center shadow-lg mb-3">
            <Film className="w-6 h-6 text-white" />
          </div>
          <h2 className="font-display font-bold text-2xl tracking-tight leading-none bg-gradient-to-r from-white via-violet-300 to-anime-neon-blue bg-clip-text text-transparent">
            {forgotPasswordMode ? 'Password Recovery' : 'Access AnimeVerse'}
          </h2>
          <p className="text-[10px] uppercase font-mono tracking-widest text-anime-neon-blue/80 mt-1.5 font-bold">
            {forgotPasswordMode ? 'MEMBER SECURITY CENTER' : 'Premium Otaku Streaming Platform'}
          </p>
        </div>

        {/* Feedback alerts */}
        {(localError || authError) && (
          <div className="mb-4 bg-red-950/40 border border-red-500/20 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-red-200">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Execution Error</span>
              <p className="text-red-300/80 mt-0.5 leading-snug break-all">
                {localError || authError}
              </p>
            </div>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 bg-emerald-950/40 border border-emerald-500/20 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-emerald-200">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Access Sync Status</span>
              <p className="text-emerald-300/80 mt-0.5 leading-snug">{successMessage}</p>
            </div>
          </div>
        )}

        {forgotPasswordMode ? (
          /* FORGOT PASSWORD FORM */
          <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
            <div className="bg-white/5 rounded-xl border border-white/5 p-4 text-xs text-white/50 leading-relaxed mb-4">
              Enter the registered email address linked to your AnimeVerse profile. We will dispatch a recovery link to restore your streaming access.
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] text-white/40 uppercase">Email address</label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@email.com"
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-xs text-white placeholder-white/20 focus:outline-none focus:border-anime-pink focus:bg-white/10"
                />
                <Mail className="absolute left-3.5 top-3 w-4 h-4 text-white/30" />
              </div>
            </div>

            <div className="flex gap-2 pt-2.5">
              <button
                type="button"
                onClick={() => setForgotPasswordMode(false)}
                className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 border border-white/5 text-xs font-bold rounded-xl transition-all cursor-pointer text-center"
              >
                Go Back
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 bg-anime-pink hover:bg-anime-pink/90 text-xs font-extrabold rounded-xl shadow-lg transition-all cursor-pointer text-center"
              >
                Dispatch Link
              </button>
            </div>
          </form>
        ) : (
          /* STANDARD LOGIN & REGISTER FORMS */
          <>
            {/* Nav Tabs */}
            <div className="flex border-b border-white/5 mb-6 text-xs text-center font-semibold text-white/55">
              <button
                onClick={() => setActiveTab('login')}
                className={`flex-1 pb-3 text-center cursor-pointer ${activeTab === 'login' ? 'text-white border-b-2 border-anime-accent font-bold' : 'hover:text-white'}`}
              >
                Sign In
              </button>
              <button
                onClick={() => setActiveTab('register')}
                className={`flex-1 pb-3 text-center cursor-pointer ${activeTab === 'register' ? 'text-white border-b-2 border-anime-accent font-bold' : 'hover:text-white'}`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleCredentialAuth} className="space-y-4">
              {activeTab === 'register' && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-white/40 uppercase">Fan username</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="My_Anim_Fan"
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-xs text-white focus:outline-none focus:border-anime-accent"
                    />
                    <User className="absolute left-3.5 top-3 w-4 h-4 text-white/30" />
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] text-white/40 uppercase">Email address</label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="otaku@animeverse.com"
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-xs text-white focus:outline-none focus:border-anime-accent"
                  />
                  <Mail className="absolute left-3.5 top-3 w-4 h-4 text-white/30" />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] text-white/40 uppercase">Password</label>
                  {activeTab === 'login' && (
                    <button
                      type="button"
                      onClick={() => setForgotPasswordMode(true)}
                      className="text-[10px] text-anime-neon-blue hover:underline"
                    >
                      Forgot?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-xs text-white focus:outline-none focus:border-anime-accent"
                  />
                  <Lock className="absolute left-3.5 top-3 w-4 h-4 text-white/30" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 mt-2 bg-gradient-to-r from-anime-accent to-pink-600 hover:from-anime-accent hover:to-pink-500 rounded-xl text-xs font-bold text-white shadow-lg shadow-anime-accent/20 active:scale-95 transition-all text-center cursor-pointer flex items-center justify-center gap-2"
              >
                {loading ? 'Authenticating...' : activeTab === 'register' ? 'Register and Claim Access' : 'Sign In To Premium Stream'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="flex items-center my-5 text-white/30 text-[10px] uppercase tracking-wider font-mono">
              <div className="flex-1 h-[1px] bg-white/5" />
              <span className="px-3">or OAuth Login</span>
              <div className="flex-1 h-[1px] bg-white/5" />
            </div>

            {/* Google OAuth Access */}
            <button
              onClick={handleGoogleClick}
              disabled={loading}
              className="w-full py-2.5 bg-white border border-white/10 hover:bg-zinc-100 rounded-xl text-xs font-bold text-zinc-950 flex items-center justify-center gap-2 shadow-lg hover:scale-101 active:scale-95 transition-all cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#EA4335" d="M12.24 10.285V14.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.578-7.859-8s3.53-8 7.859-8c2.46 0 4.105 1.025 5.047 1.926l3.227-3.227C18.251 1.045 15.405 0 12.24 0c-6.63 0-12 5.37-12 12s5.37 12 12 12c6.926 0 11.52-4.874 11.52-11.726 0-.788-.085-1.39-.189-1.989H12.24z"/>
              </svg>
              Google Authentication Sync
            </button>

            {/* QUICK SANDBOX SIMULATION MODES IN TESTING */}
            <div className="mt-8 border-t border-white/5 pt-4">
              <div className="flex items-center gap-1 text-white/40 text-[9px] uppercase tracking-wider font-mono mb-2.5 justify-center">
                <HelpCircle className="w-3.5 h-3.5 text-anime-neon-blue" />
                <span>Simulated Evaluators (1-Click Logs)</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                <button
                  type="button"
                  onClick={() => handleQuickSandboxAccess(true)}
                  disabled={loading}
                  className="w-full text-center px-2 py-1.5 bg-cyan-950/40 border border-cyan-500/20 text-cyan-300 rounded hover:bg-cyan-900/30 transition-all cursor-pointer"
                >
                  Log Admin Role
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickSandboxAccess(false)}
                  disabled={loading}
                  className="w-full text-center px-1.5 py-1.5 bg-violet-950/40 border border-violet-500/20 text-violet-300 rounded hover:bg-violet-900/30 transition-all cursor-pointer"
                >
                  Log Standard User
                </button>
              </div>
            </div>
          </>
        )}

        {/* Back To Home Indicator Banner */}
        <div className="mt-6 text-center">
          <button 
            onClick={onNavigateHome}
            className="text-[10px] text-white/40 hover:text-white underline cursor-pointer"
          >
            Cancel and Return to Home Page
          </button>
        </div>

      </div>
    </div>
  );
};
export default AuthScreen;
