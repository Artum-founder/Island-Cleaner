import { Link } from "wouter";
import { buttonClass } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="h-full overflow-y-auto flex flex-col items-center justify-center p-6 text-center bg-background">
      <p className="text-8xl font-display font-black text-primary mb-4">404</p>
      <h1 className="text-2xl mb-3">Off the map</h1>
      <p className="text-muted-foreground mb-8 max-w-md">There is nothing at this address, not even trash.</p>
      <Link href="/" className={buttonClass("primary", "lg")}>Back to the start</Link>
    </div>
  );
}
