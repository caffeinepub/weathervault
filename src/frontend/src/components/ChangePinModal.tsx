import { Check, KeyRound, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useChangePin } from "../hooks/useQueries";

interface ChangePinModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ChangePinModal({ open, onClose }: ChangePinModalProps) {
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const { mutateAsync: changePin, isPending } = useChangePin();

  function handleClose() {
    setCurrentPin("");
    setNewPin("");
    setConfirmPin("");
    setSuccess(false);
    setErrorMsg("");
    onClose();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (currentPin.length !== 4) {
      setErrorMsg("Current PIN must be 4 digits.");
      return;
    }
    if (newPin.length !== 4) {
      setErrorMsg("New PIN must be 4 digits.");
      return;
    }
    if (newPin !== confirmPin) {
      setErrorMsg("New PINs do not match.");
      return;
    }

    try {
      await changePin({ oldPin: currentPin, newPin });
      setSuccess(true);
      setTimeout(() => handleClose(), 1500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to change PIN.");
    }
  }

  function numericOnly(val: string) {
    return val.replace(/[^0-9]/g, "").slice(0, 4);
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.96 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            data-ocid="change_pin.dialog"
            className="fixed bottom-0 left-0 right-0 z-50 bg-background rounded-t-3xl shadow-card-hover p-6 pb-10 max-w-md mx-auto"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <KeyRound size={20} className="text-primary" />
                <h2 className="font-bold text-foreground text-lg">
                  Change PIN
                </h2>
              </div>
              <button
                type="button"
                data-ocid="change_pin.close_button"
                onClick={handleClose}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center hover:bg-accent transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <AnimatePresence mode="wait">
              {success ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  data-ocid="change_pin.success_state"
                  className="flex flex-col items-center gap-3 py-6"
                >
                  <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
                    <Check size={28} className="text-green-600" />
                  </div>
                  <p className="text-foreground font-semibold">
                    PIN changed successfully!
                  </p>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  onSubmit={handleSubmit}
                  className="flex flex-col gap-4"
                >
                  <div>
                    <label
                      htmlFor="current-pin"
                      className="text-sm font-medium text-foreground mb-1.5 block"
                    >
                      Current PIN
                    </label>
                    <input
                      id="current-pin"
                      data-ocid="change_pin.input"
                      type="password"
                      inputMode="numeric"
                      value={currentPin}
                      onChange={(e) =>
                        setCurrentPin(numericOnly(e.target.value))
                      }
                      placeholder="••••"
                      className="w-full h-12 rounded-xl border border-input bg-muted px-4 text-center text-lg tracking-widest outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="new-pin"
                      className="text-sm font-medium text-foreground mb-1.5 block"
                    >
                      New PIN
                    </label>
                    <input
                      id="new-pin"
                      data-ocid="change_pin.textarea"
                      type="password"
                      inputMode="numeric"
                      value={newPin}
                      onChange={(e) => setNewPin(numericOnly(e.target.value))}
                      placeholder="••••"
                      className="w-full h-12 rounded-xl border border-input bg-muted px-4 text-center text-lg tracking-widest outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="confirm-pin"
                      className="text-sm font-medium text-foreground mb-1.5 block"
                    >
                      Confirm New PIN
                    </label>
                    <input
                      id="confirm-pin"
                      type="password"
                      inputMode="numeric"
                      value={confirmPin}
                      onChange={(e) =>
                        setConfirmPin(numericOnly(e.target.value))
                      }
                      placeholder="••••"
                      className="w-full h-12 rounded-xl border border-input bg-muted px-4 text-center text-lg tracking-widest outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                    />
                  </div>

                  {errorMsg && (
                    <p
                      data-ocid="change_pin.error_state"
                      className="text-destructive text-sm"
                    >
                      {errorMsg}
                    </p>
                  )}

                  <button
                    data-ocid="change_pin.submit_button"
                    type="submit"
                    disabled={isPending}
                    className="h-12 rounded-xl text-white font-semibold text-sm transition-all disabled:opacity-50 mt-1"
                    style={{
                      background:
                        "linear-gradient(135deg, oklch(0.60 0.13 240), oklch(0.57 0.15 290))",
                    }}
                  >
                    {isPending ? "Changing..." : "Change PIN"}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
