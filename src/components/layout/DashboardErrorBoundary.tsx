"use client";

import { Component, type ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface Props { children: ReactNode }
interface State { hasError: boolean; message: string }

export class DashboardErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message ?? "Beklenmeyen hata" };
  }

  handleReset = () => {
    this.setState({ hasError: false, message: "" });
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
      </div>
    );
  }
}
