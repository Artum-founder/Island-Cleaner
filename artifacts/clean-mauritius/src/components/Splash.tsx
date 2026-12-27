export function Splash() {
  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center bg-background" role="status" aria-label="Loading">
      <img src={`${import.meta.env.BASE_URL}images/logo-mark.webp`} alt="" className="w-20 h-20 rounded-3xl animate-pulse" />
    </div>
  );
}
