import type { Metadata } from "next";
import SignalMatrixBoard from "@/components/ui/signal-matrix-board";

export const metadata: Metadata = {
  title: "Signal Matrix Board",
  description: "An animated health-signal dashboard with overview, blood panel, and recovery views.",
};

export default function SignalMatrixBoardPage() {
  return (
    <main className="min-h-screen">
      <SignalMatrixBoard />
    </main>
  );
}
