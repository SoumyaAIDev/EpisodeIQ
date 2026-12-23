
import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const show = useCallback((message, kind = "success") => {
    const id = crypto.randomUUID();

    setToasts((list) => [
      ...list,
      { id, message, kind },
    ]);

    setTimeout(
      () => setToasts((list) => list.filter((t) => t.id !== id)),
      4500
    );
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}

      <div
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2"
        role="status"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="flex max-w-sm items-start gap-2 rounded-lg bg-ink px-4 py-3 text-sm text-white shadow-lg"
          >
            {t.kind === "error" ? (
              <XCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-300"
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                aria-hidden="true"
              />
            )}

            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
