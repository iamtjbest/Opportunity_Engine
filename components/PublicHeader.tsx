import Link from "next/link";

export default function PublicHeader({ isSignedIn = false }: { isSignedIn?: boolean }) {
  return (
    <header className="border-b border-black/10 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-5">
          <Link href="/" className="text-2xl font-extrabold tracking-tight text-primary">
            Opzy
          </Link>
          <nav aria-label="Public navigation" className="flex items-center gap-4 text-sm font-semibold text-ink/75">
            <Link href="/about" className="hover:text-ink">
              About
            </Link>
            <Link href="/faq" className="hover:text-ink">
              FAQ
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {isSignedIn ? (
            <Link
              href="/dashboard"
              className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Open dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl border border-black/20 px-4 py-2 text-sm font-semibold hover:bg-black/5"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
