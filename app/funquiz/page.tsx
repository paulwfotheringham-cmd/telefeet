import type { Metadata } from "next";
import { FunQuizClient } from "./funquiz-client";

export const metadata: Metadata = {
  title: "A Selection of Games",
  description:
    "Two-player multiplayer general knowledge quiz with room codes — science, geography, history, and more.",
};

export default function FunQuizPage({
  searchParams,
}: {
  searchParams?: { game?: string };
}) {
  return (
    <div className="min-h-[100dvh] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950 via-slate-950 to-black">
      <FunQuizClient gameQuery={searchParams?.game} />
    </div>
  );
}
