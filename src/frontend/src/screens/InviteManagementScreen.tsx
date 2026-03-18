import { ArrowLeft, Check, Copy, Loader2, Plus, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { useCreateInviteCode, useInviteCodes } from "../hooks/useQueries";

interface InviteManagementScreenProps {
  onBack: () => void;
}

function formatDate(ts: bigint): string {
  const ms = Number(ts) / 1_000_000;
  return new Date(ms).toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function InviteManagementScreen({
  onBack,
}: InviteManagementScreenProps) {
  const [newCode, setNewCode] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const { data: codes, isLoading } = useInviteCodes();
  const { mutateAsync: createCode, isPending: isCreating } =
    useCreateInviteCode();

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const code = newCode.trim();
    if (!code) return;
    try {
      await createCode(code);
      setNewCode("");
      toast.success("Invite code created!");
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to create invite code");
    }
  }

  function handleCopy(code: string) {
    navigator.clipboard.writeText(code).then(() => {
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
      toast.success("Code copied!");
    });
  }

  const unusedCodes = (codes ?? []).filter((c) => !c.used);
  const usedCodes = (codes ?? []).filter((c) => c.used);

  return (
    <motion.div
      initial={{ x: "100%", opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: "100%", opacity: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      data-ocid="invite.page"
      className="fixed inset-0 z-50 flex flex-col bg-background"
    >
      <div
        className="flex items-center gap-3 px-5 pt-12 pb-4"
        style={{
          background:
            "linear-gradient(135deg, oklch(0.60 0.13 240), oklch(0.57 0.15 290))",
        }}
      >
        <button
          type="button"
          data-ocid="invite.close_button"
          onClick={onBack}
          className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-white"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-white font-bold text-xl">Invite Management</h1>
          <p className="text-white/60 text-xs">Admin only</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-6">
        {/* Create new code */}
        <section>
          <h2 className="text-sm font-semibold text-foreground mb-3">
            Create Invite Code
          </h2>
          <form onSubmit={handleCreate} className="flex gap-2">
            <input
              data-ocid="invite.input"
              type="text"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder="e.g. FRIEND2024"
              className="flex-1 bg-muted rounded-xl px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/30 transition-all"
              autoComplete="off"
            />
            <button
              type="submit"
              data-ocid="invite.submit_button"
              disabled={isCreating || !newCode.trim()}
              className="w-11 h-11 rounded-xl flex items-center justify-center text-white transition-all disabled:opacity-40 flex-shrink-0"
              style={{
                background:
                  "linear-gradient(135deg, oklch(0.60 0.13 240), oklch(0.57 0.15 290))",
              }}
            >
              {isCreating ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Plus size={18} />
              )}
            </button>
          </form>
        </section>

        {/* Active codes */}
        <section>
          <h2 className="text-sm font-semibold text-foreground mb-3">
            Active Codes
            {unusedCodes.length > 0 && (
              <span className="ml-2 text-xs bg-primary/10 text-primary rounded-full px-2 py-0.5">
                {unusedCodes.length}
              </span>
            )}
          </h2>
          {isLoading ? (
            <div
              data-ocid="invite.loading_state"
              className="flex flex-col gap-2"
            >
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-14 bg-muted rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : unusedCodes.length === 0 ? (
            <div
              data-ocid="invite.empty_state"
              className="text-center py-8 text-muted-foreground text-sm"
            >
              No active invite codes. Create one above.
            </div>
          ) : (
            <ul className="flex flex-col gap-2" data-ocid="invite.list">
              <AnimatePresence initial={false}>
                {unusedCodes.map((code, idx) => (
                  <motion.li
                    key={code.code}
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ delay: idx * 0.04 }}
                    data-ocid={`invite.item.${idx + 1}`}
                    className="flex items-center gap-3 bg-card border border-border rounded-xl px-4 py-3"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-mono font-semibold text-sm text-foreground">
                        {code.code}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Created {formatDate(code.created)}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-ocid={`invite.secondary_button.${idx + 1}`}
                      onClick={() => handleCopy(code.code)}
                      className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors hover:bg-muted"
                    >
                      {copiedCode === code.code ? (
                        <Check size={16} className="text-green-500" />
                      ) : (
                        <Copy size={16} className="text-muted-foreground" />
                      )}
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>

        {/* Used codes */}
        {usedCodes.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-muted-foreground mb-3">
              Used Codes
            </h2>
            <ul className="flex flex-col gap-2">
              {usedCodes.map((code, idx) => (
                <li
                  key={code.code}
                  data-ocid={`invite.row.${idx + 1}`}
                  className="flex items-center gap-3 bg-muted/50 border border-border rounded-xl px-4 py-3 opacity-60"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-mono text-sm text-foreground line-through">
                      {code.code}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Used · Created {formatDate(code.created)}
                    </p>
                  </div>
                  <X
                    size={14}
                    className="text-muted-foreground flex-shrink-0"
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </motion.div>
  );
}
