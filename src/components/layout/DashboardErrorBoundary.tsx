"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface Props { children: ReactNode }
interface State { hasError: boolean; message: string; stack: string }

export class DashboardErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: "", stack: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message ?? "Beklenmeyen hata",
      stack: error?.stack ?? "",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Browser console'a tam stack ve component tree bas — debug için kritik.
    console.error("[DashboardErrorBoundary] yakalanan hata:", error);
    console.error("[DashboardErrorBoundary] component stack:", info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: "", stack: "" });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex flex-col items-center justify-center py-24 text-center gap-5 px-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10 ring-1 ring-red-500/20">
          <AlertTriangle className="h-7 w-7 text-red-400" />
        </div>
        <div>
          <p className="text-lg font-semibold text-white">Bir sorun oluştu</p>
          <p className="mt-1 text-sm text-slate-400 max-w-sm">
            {this.state.message || "Bu sayfayı yüklerken beklenmeyen bir hata meydana geldi."}
          </p>
        </div>
        <button
          onClick={this.handleReset}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors"
        >
          <RefreshCw className="h-4 w-4" />
          Yeniden Dene
        </button>

        {/* Dev: stack trace gösterimi. Production'da gizlenir. */}
        {process.env.NODE_ENV !== "production" && this.state.stack && (
          <details className="mt-4 w-full max-w-2xl text-left">
            <summary className="text-xs text-slate-500 cursor-pointer hover:text-slate-300">
              Hata detayları (geliştirici)
            </summary>
            <pre className="mt-2 overflow-auto rounded-lg bg-black/40 p-3 text-[10px] text-red-300 max-h-64">
              {this.state.stack}
            </pre>
          </details>
        )}
      </div>
    );
  }
}
