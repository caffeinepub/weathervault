import { ArrowLeft, Delete } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useVerifyPin } from "../hooks/useQueries";

interface PinScreenProps {
  onSuccess: () => void;
  onBack: () => void;
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"];

export default function PinScreen({ onSuccess, onBack }: PinScreenProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [shake, setShake] = useState(false);
  const { mutateAsync: verifyPin, isPending } = useVerifyPin();

  useEffect(() => {
    if (pin.length === 4) {
      verifyPin(pin)
        .then((ok) => {
          if (ok) {
            onSuccess();
          } else {
            setError("Incorrect PIN. Try again.");
            setShake(true);
            setTimeout(() => {
              setShake(false);
              setPin("");
              setError("");
            }, 800);
          }
        })
        .catch(() => {
          setError("Something went wrong.");
          setShake(true);
          setTimeout(() => {
            setShake(false);
            setPin("");
            setError("");
          }, 800);
        });
    }
  }, [pin, verifyPin, onSuccess]);

  function pressKey(key: string) {
    if (isPending) return;
    if (key === "del") {
      setPin((p) => p.slice(0, -1));
    } else if (pin.length < 4) {
      setPin((p) => p + key);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 60 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 60 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      data-ocid="pin.page"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center"
      style={{
        background:
          "linear-gradient(160deg, oklch(0.25 0.12 240) 0%, oklch(0.20 0.14 290) 100%)",
      }}
    >
      <button
        type="button"
        data-ocid="pin.close_button"
        onClick={onBack}
        className="absolute top-12 left-5 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors"
      >
        <ArrowLeft size={20} />
      </button>

      <div className="flex flex-col items-center gap-8 w-full max-w-xs px-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center">
            <span className="text-3xl">🔐</span>
          </div>
          <h1 className="text-white text-2xl font-bold">Enter PIN</h1>
          <p className="text-white/60 text-sm text-center">
            Enter your 4-digit PIN to access private chats
          </p>
        </div>

        <motion.div
          className="flex items-center gap-4"
          animate={shake ? { x: [0, -10, 10, -10, 10, 0] } : {}}
          transition={{ duration: 0.4 }}
        >
          {[0, 1, 2, 3].map((i) => (
            <motion.div
              key={i}
              animate={{
                scale: pin.length > i ? 1.2 : 1,
                backgroundColor:
                  error && shake
                    ? "oklch(0.65 0.22 27)"
                    : pin.length > i
                      ? "oklch(1 0 0)"
                      : "oklch(1 0 0 / 0.25)",
              }}
              transition={{ duration: 0.15 }}
              data-ocid={`pin.checkbox.${i + 1}`}
              className="w-4 h-4 rounded-full"
            />
          ))}
        </motion.div>

        <AnimatePresence>
          {error && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              data-ocid="pin.error_state"
              className="text-red-400 text-sm font-medium -mt-4"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-3 gap-4 w-full">
          {KEYS.map((key) => {
            if (key === "") return <div key="empty" />;
            return (
              <button
                key={key}
                type="button"
                data-ocid={key === "del" ? "pin.delete_button" : "pin.button"}
                onClick={() => pressKey(key)}
                disabled={isPending}
                className="h-16 rounded-2xl bg-white/10 text-white font-semibold text-xl hover:bg-white/20 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center"
              >
                {key === "del" ? <Delete size={20} /> : key}
              </button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
