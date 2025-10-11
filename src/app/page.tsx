'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { SiteHeader } from '@/components/site-header';
import { ArrowRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function Home() {
  const heroImage = PlaceHolderImages.find(img => img.id === 'quiz-hero');
  const [topic, setTopic] = useState('');
  const router = useRouter();

  const handleStartQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (topic.trim()) {
      router.push(`/quiz?topic=${encodeURIComponent(topic.trim())}`);
    } else {
      router.push('/quiz');
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      <SiteHeader />
      <main className="flex-1">
        <section className="container mx-auto px-4 py-16 md:py-24">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="flex flex-col items-start text-left">
              <h1 className="font-headline text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter mb-4">
                Challenge Yourself with the <span className="text-primary">Adaptive Quiz</span>.
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-xl">
                An intelligent quiz that adapts to your knowledge. Pick a topic or start a random quiz. Questions get harder as you get smarter. Powered by AI.
              </p>
              <form onSubmit={handleStartQuiz} className="w-full max-w-sm flex flex-col gap-4">
                <div className='space-y-2'>
                  <Label htmlFor="topic-input">Choose a Topic (optional)</Label>
                  <Input 
                    id="topic-input"
                    placeholder="e.g., World History, React.js, Biology"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  />
                </div>
                <Button type="submit" size="lg">
                  Start Quiz <ArrowRight className="ml-2" />
                </Button>
              </form>
            </div>
            <div className="relative h-64 md:h-96 rounded-lg overflow-hidden shadow-2xl">
              {heroImage && (
                <Image
                  src={heroImage.imageUrl}
                  alt={heroImage.description}
                  fill
                  style={{ objectFit: 'cover' }}
                  priority
                  data-ai-hint={heroImage.imageHint}
                />
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
