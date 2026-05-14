import { Download, Share2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type DeferredPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

const DISMISS_KEY = "pwa-install-banner-dismissed-v2";

export function ShareAppButton({ compact = false }: { compact?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const shareData = {
      title: "Mis finanzas",
      text: "Abre tu planeador financiero personal.",
      url: window.location.origin
    };

    if (navigator.share) {
      await navigator.share(shareData);
      return;
    }

    await navigator.clipboard?.writeText(shareData.url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  }

  return (
    <button className={compact ? "icon-text" : "primary"} type="button" onClick={() => void handleShare()}>
      <Share2 size={16} />
      {copied ? "Link copiado" : "Compartir"}
    </button>
  );
}

export function InstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<DeferredPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    setDismissed(window.localStorage.getItem(DISMISS_KEY) === "true");
    const standalone = window.matchMedia?.("(display-mode: standalone)")?.matches
      || Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    setIsStandalone(Boolean(standalone));

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as DeferredPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
  }, []);

  const isiPhoneSafari = useMemo(() => {
    const ua = window.navigator.userAgent;
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
    return isIos && isSafari;
  }, []);

  if (dismissed || isStandalone) return null;

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  }

  function close() {
    window.localStorage.setItem(DISMISS_KEY, "true");
    setDismissed(true);
  }

  return (
    <section className="install-banner">
      <div className="install-copy">
        <strong>Instala Mis finanzas en tu iPhone</strong>
        <span>
          {deferredPrompt
            ? "Puedes instalar esta app para abrirla como una aplicacion y tener acceso rapido desde tu pantalla de inicio."
            : isiPhoneSafari
              ? "Toca Compartir en esta tarjeta o en Safari, luego selecciona Anadir a pantalla de inicio."
              : "Usa Compartir para enviar el link o abre el menu del navegador y elige Instalar app."}
        </span>
      </div>
      <div className="install-actions">
        {deferredPrompt ? (
          <button className="primary" type="button" onClick={() => void handleInstall()}>
            <Download size={16} /> Instalar app
          </button>
        ) : (
          <ShareAppButton />
        )}
        <div className="install-hint">
          <Share2 size={16} />
          <span>Compartir</span>
          <span>+</span>
          <span>Anadir</span>
        </div>
        <button className="icon-only" type="button" onClick={close} aria-label="Cerrar ayuda de instalacion">
          <X size={16} />
        </button>
      </div>
    </section>
  );
}
