import { Component, type ErrorInfo, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly = "The cosmos hit an unexpected glitch. Tap below to reload.";
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error) {
        if (parsed.error.toLowerCase().includes("quota exceeded")) {
          friendly =
            "Daily database quota has been reached. Quota resets tomorrow at midnight Pacific.";
        } else if (
          parsed.error.toLowerCase().includes("missing or insufficient")
        ) {
          friendly =
            "Account permission check failed. Please reload and sign in again.";
        }
      }
    } catch {
      if (error.message && error.message.length < 180) {
        friendly = error.message;
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("App ErrorBoundary caught:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="cosmic-stage min-h-dvh-safe w-full flex items-center justify-center p-5">
          <div className="w-[460px] max-w-[calc(100vw-24px)] rounded-[28px] widget-card p-6 sm:p-8 text-center space-y-4">
            <span className="inline-block font-arcade text-xs font-bold uppercase tracking-wider text-[#ff7be2]">
              ✦ COSMIC INTERFERENCE
            </span>
            <h1 className="font-display text-[24px] font-extrabold text-white leading-tight">
              Something went sideways
            </h1>
            <p className="text-[14.5px] font-medium text-[#dcd1fc] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="pixel-btn-lime inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl px-6 py-3 font-arcade text-xs sm:text-sm font-bold uppercase tracking-wide cursor-pointer"
            >
              <RefreshCw className="h-4 w-4 stroke-[2.5]" />
              <span>Reload Blame Tsuki</span>
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
