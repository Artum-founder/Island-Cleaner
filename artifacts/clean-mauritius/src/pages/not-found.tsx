import React from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-background">
      <h1 className="text-8xl font-display font-black text-primary mb-4">404</h1>
      <h2 className="text-2xl font-bold mb-4">Off the map!</h2>
      <p className="text-muted-foreground mb-8 max-w-md">
        Looks like you wandered into uncharted territory. Let's get back to cleaning the island.
      </p>
      <Link href="/">
        <Button size="lg">Return to Base</Button>
      </Link>
    </div>
  );
}
