export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center">
      <p className="text-sm font-medium uppercase tracking-[0.2em] text-zinc-500">bagibon</p>
      <h1 className="max-w-xl text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl dark:text-zinc-50">
        Split the bill in seconds.
      </h1>
      <p className="max-w-md text-base leading-7 text-zinc-600 dark:text-zinc-400">
        Photograph a receipt, correct what the AI misread, and share a fair split on WhatsApp.
      </p>
    </main>
  );
}