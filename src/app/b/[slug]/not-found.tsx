import Link from 'next/link';

export default function BriefNotFoundPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-16 sm:px-6">
      <div className="border border-rule bg-sheet p-6">
        <h1 className="font-serif text-[22px] font-medium text-ink">Draft not found</h1>
        <p className="mt-2 text-[15px] text-ink-2">
          This draft link does not exist or has been deleted.
        </p>
        <div className="mt-4">
          <Link
            href="/"
            className="inline-block rounded-sm border border-ink bg-ink px-4 py-2 text-[14px] font-medium text-sheet transition-colors duration-120 hover:bg-ink-2"
          >
            Back to BriefReady
          </Link>
        </div>
      </div>
    </main>
  );
}
