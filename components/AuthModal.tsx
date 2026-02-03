import React, { useState } from 'react';
import { signInWithGoogle, signInWithEmail, signUpWithEmail } from '../services/supabase';
import { Mail, Lock, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';

const AuthModal: React.FC = () => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    setNeedsConfirmation(false);

    try {
      if (isSignUp) {
        const data = await signUpWithEmail(email, password);
        if (data.user && !data.session) {
            setNeedsConfirmation(true);
        }
      } else {
        await signInWithEmail(email, password);
      }
    } catch (err: any) {
      let msg = err.message || "Authentication failed.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
      setError(null);
      try {
          await signInWithGoogle();
      } catch (err: any) {
          setError(err.message || "Google login failed.");
      }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-300">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden flex flex-col border border-stone-200">
        <div className="p-5 text-center bg-stone-50/50 border-b border-stone-100">
          <div className="w-10 h-10 bg-white border border-stone-200 text-amber-600 rounded-lg flex items-center justify-center mx-auto mb-2 shadow-sm">
             <span className="font-serif font-bold text-xl">L</span>
          </div>
          <h2 className="font-display text-xl font-bold text-stone-900 leading-tight">Lumina Wisdom</h2>
          <p className="text-stone-400 text-[11px] font-medium tracking-wide">Enter the universal sanctuary.</p>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-3 p-2 bg-red-50 text-red-600 rounded-md text-[11px] flex items-center gap-2 border border-red-100">
              <AlertCircle size={14} />
              {error}
            </div>
          )}

          {needsConfirmation ? (
             <div className="p-4 bg-amber-50 text-amber-800 rounded-lg flex flex-col items-center text-center">
                <CheckCircle2 size={24} className="mb-2 text-amber-600" />
                <h4 className="font-semibold text-xs mb-1">Check your email</h4>
                <p className="text-[10px]">Confirmation link sent to <strong>{email}</strong>.</p>
                <button onClick={() => setNeedsConfirmation(false)} className="mt-2 text-[10px] underline text-amber-600">Back</button>
             </div>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="space-y-3 mb-4">
                  <div>
                    <label className="block text-[9px] font-bold text-stone-500 uppercase tracking-widest mb-1 pl-1">Email Address</label>
                    <div className="relative">
                        <Mail className="absolute left-3 top-2.5 text-stone-300 w-3.5 h-3.5" />
                        <input 
                          type="email" 
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full pl-9 pr-4 py-2 border border-stone-200 rounded-lg text-xs text-stone-900 focus:ring-1 focus:ring-amber-500/30 outline-none bg-white placeholder-stone-300"
                          placeholder="seeker@wisdom.org"
                          required
                        />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-stone-500 uppercase tracking-widest mb-1 pl-1">Password</label>
                    <div className="relative">
                        <Lock className="absolute left-3 top-2.5 text-stone-300 w-3.5 h-3.5" />
                        <input 
                          type="password" 
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-9 pr-4 py-2 border border-stone-200 rounded-lg text-xs text-stone-900 focus:ring-1 focus:ring-amber-500/30 outline-none bg-white placeholder-stone-300"
                          placeholder="••••••••"
                          required
                          minLength={6}
                        />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-stone-900 text-white hover:bg-stone-950 py-2 rounded-lg transition-all text-xs font-bold shadow-sm flex items-center justify-center gap-2 mt-2"
                  >
                    {isLoading && <Loader2 className="w-3 h-3 animate-spin" />}
                    {isSignUp ? 'BEGIN JOURNEY' : 'STEP INSIDE'}
                  </button>
              </form>

              <div className="relative my-4 flex items-center">
                <div className="flex-grow border-t border-stone-100"></div>
                <span className="flex-shrink mx-2 text-[9px] uppercase font-bold text-stone-300">Or continue with</span>
                <div className="flex-grow border-t border-stone-100"></div>
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                className="w-full flex items-center justify-center gap-2 bg-white border border-stone-200 text-stone-600 hover:bg-stone-50 py-2 rounded-lg transition-all font-bold shadow-sm text-xs"
              >
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-3.5 h-3.5" alt="Google" />
                Google
              </button>

              <p className="text-center mt-4 text-[11px] text-stone-400 font-medium">
                {isSignUp ? "Already a seeker?" : "First time here?"}
                <button type="button" onClick={() => setIsSignUp(!isSignUp)} className="ml-1 text-amber-600 font-bold hover:underline">
                  {isSignUp ? 'Sign In' : 'Sign Up'}
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthModal;