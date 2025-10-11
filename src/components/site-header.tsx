import Link from 'next/link';
import { BrainCircuit } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        <Link href="/" className="flex items-center space-x-2 mr-auto">
          <BrainCircuit className="h-6 w-6 text-primary" />
          <span className="font-headline text-lg font-bold">
            Adaptive Quiz
          </span>
        </Link>
      </div>
    </header>
  );
}
