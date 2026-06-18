import Link from "next/link";
import { RegisterForm } from "@/components/auth/RegisterForm";

export default function RegisterPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-black px-4">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-1/4 top-0 h-96 w-96 rounded-full bg-blue-500/5 blur-3xl" />
        <div className="absolute -right-1/4 bottom-0 h-96 w-96 rounded-full bg-amber-400/5 blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm">
        <div className="mb-8 text-center">
          <Link
            href="/"
            className="text-lg font-semibold tracking-tight text-zinc-50"
          >
            NexTask
          </Link>
          <p className="mt-1 text-xs text-zinc-500">
            High-performance task management for dev teams
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-6 shadow-2xl backdrop-blur-xl">
          <h1 className="mb-1 text-sm font-semibold tracking-tight text-zinc-50">
            Create your account
          </h1>
          <p className="mb-6 text-xs text-zinc-500">
            Get started with your team workspace
          </p>
          <RegisterForm />
        </div>
      </div>
    </div>
  );
}
