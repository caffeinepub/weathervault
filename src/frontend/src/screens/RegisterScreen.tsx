import { ArrowLeft, Loader2, LogIn, UserPlus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useRegisterWithInvite } from "../hooks/useQueries";

interface RegisterScreenProps {
  onSuccess: () => void;
  onBack: () => void;
}

export default function RegisterScreen({
  onSuccess,
  onBack,
}: RegisterScreenProps) {
  const [inviteCode, setInviteCode] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const { mutateAsync: register, isPending } = useRegisterWithInvite();
  const { identity, login, isLoggingIn, isInitializing } =
    useInternetIdentity();

  const isLoggedIn = !!identity && !identity.getPrincipal().isAnonymous();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const code = inviteCode.trim();
    const name = username.trim();
    if (!code) {
      setError("Please enter your invite code.");
      return;
    }
    if (!name || name.length < 2) {
      setError("Username must be at least 2 characters.");
      return;
    }
    try {
      await register({ inviteCode: code, username: name });
      onSuccess();
    } catch (err: any) {
      setError(err?.message ?? "Registration failed. Check your invite code.");
    }
  }

  const bgStyle = {
    background:
      "linear-gradient(160deg, oklch(0.25 0.12 240) 0%, oklch(0.20 0.14 290) 100%)",
  };

  if (isInitializing) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center"
        style={bgStyle}
      >
        <Loader2 size={32} className="animate-spin text-white/70" />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 60 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 60 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      data-ocid="register.page"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6"
      style={bgStyle}
    >
      <button
        type="button"
        data-ocid="register.close_button"
        onClick={onBack}
        className="absolute top-12 left-5 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors"
      >
        <ArrowLeft size={20} />
      </button>

      <div className="w-full max-w-xs flex flex-col gap-8">
        <div className="flex flex-col items-center gap-3">
          <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center">
            <UserPlus size={28} className="text-white" />
          </div>
          <h1 className="text-white text-2xl font-bold">Join WeatherVault</h1>
          {!isLoggedIn ? (
            <p className="text-white/60 text-sm text-center">
              You need to log in first to register with your invite code.
            </p>
          ) : (
            <p className="text-white/60 text-sm text-center">
              Enter your invite code and choose a username to get started.
            </p>
          )}
        </div>

        <AnimatePresence mode="wait">
          {!isLoggedIn ? (
            <motion.div
              key="login-gate"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col gap-4"
            >
              <button
                type="button"
                data-ocid="register.primary_button"
                onClick={() => login()}
                disabled={isLoggingIn}
                className="w-full py-3.5 rounded-xl font-semibold text-white transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                style={{
                  background:
                    "linear-gradient(135deg, oklch(0.60 0.13 240), oklch(0.57 0.15 290))",
                }}
              >
                {isLoggingIn ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Logging in...
                  </>
                ) : (
                  <>
                    <LogIn size={18} />
                    Login with Internet Identity
                  </>
                )}
              </button>
            </motion.div>
          ) : (
            <motion.form
              key="register-form"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              onSubmit={handleSubmit}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="invite-code"
                  className="text-white/70 text-xs font-medium uppercase tracking-wider"
                >
                  Invite Code
                </label>
                <input
                  id="invite-code"
                  data-ocid="register.input"
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="Enter your invite code"
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder:text-white/40 outline-none focus:ring-2 focus:ring-white/30 transition-all text-sm"
                  autoComplete="off"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="username"
                  className="text-white/70 text-xs font-medium uppercase tracking-wider"
                >
                  Username
                </label>
                <input
                  id="username"
                  data-ocid="register.textarea"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Choose a username"
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder:text-white/40 outline-none focus:ring-2 focus:ring-white/30 transition-all text-sm"
                  autoComplete="off"
                  maxLength={30}
                />
              </div>

              <AnimatePresence>
                {error && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    data-ocid="register.error_state"
                    className="text-red-400 text-sm font-medium"
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>

              <button
                type="submit"
                data-ocid="register.submit_button"
                disabled={isPending}
                className="w-full py-3.5 rounded-xl font-semibold text-white transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                style={{
                  background:
                    "linear-gradient(135deg, oklch(0.60 0.13 240), oklch(0.57 0.15 290))",
                }}
              >
                {isPending ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Joining...
                  </>
                ) : (
                  "Join Chat"
                )}
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
