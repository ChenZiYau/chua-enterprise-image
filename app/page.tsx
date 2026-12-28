/** Public landing. There is nothing to sign in to here: galleries are reached
 *  only through the per-property links shared from the dashboard, and photos
 *  are managed inside the dashboard itself. */
export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center px-6 py-16">
      <p className="text-sm font-semibold tracking-[-0.01em] text-slate">Chua Enterprise</p>
      <h1 className="name-in mt-6 text-balance text-[clamp(2.5rem,9vw,4rem)] font-bold leading-[0.95] tracking-[-0.03em]">
        Property photos
      </h1>
      <p className="mt-5 max-w-md text-[0.9375rem] leading-relaxed text-slate">
        Each home has its own photo link. Open the link we sent you to see its photos.
      </p>
    </main>
  );
}
