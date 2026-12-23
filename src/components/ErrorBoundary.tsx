"use client";

import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** hata sonrası sıfırlama için değişen anahtar (ör. kod metni) */
  resetKey?: string;
}

export class ErrorBoundary extends Component<Props, { error: Error | null; key?: string }> {
  state: { error: Error | null; key?: string } = { error: null, key: this.props.resetKey };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  static getDerivedStateFromProps(props: Props, state: { error: Error | null; key?: string }) {
    // girdi değişince hatayı temizle
    if (props.resetKey !== state.key) return { error: null, key: props.resetKey };
    return null;
  }

  componentDidCatch(error: Error) {
    console.error("Görselleştirici hatası:", error);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="card p-4 text-sm" role="alert">
          <p className="font-semibold">Bu bölüm gösterilirken beklenmeyen bir hata oluştu.</p>
          <p className="mt-1 text-muted">Kodunu değiştirip tekrar çalıştırmayı dene. Sorun sürerse sayfayı yenile.</p>
          <button className="btn mt-3" onClick={() => this.setState({ error: null })}>
            Yeniden dene
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
