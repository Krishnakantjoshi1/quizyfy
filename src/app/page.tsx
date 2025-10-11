'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { SiteHeader } from '@/components/site-header';
import { ArrowRight, Book, BrainCircuit, Dna, HistoryIcon, Lightbulb } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';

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
  
  const popularTopics = [
    { name: 'World History', icon: HistoryIcon },
    { name: 'React.js', icon: Lightbulb },
    { name: 'Biology', icon: Dna },
    { name: 'Classic Literature', icon: Book },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-muted/20">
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
              <Card className="w-full max-w-md">
                <CardContent className="pt-6">
                  <form onSubmit={handleStartQuiz} className="w-full flex flex-col gap-4">
                    <div className='space-y-2'>
                      <Label htmlFor="topic-input" className="font-semibold">Choose a Topic (optional)</Label>
                      <Input 
                        id="topic-input"
                        placeholder="Enter any topic you can imagine..."
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                      />
                    </div>
                    <Button type="submit" size="lg" className='w-full'>
                      Start Quiz <ArrowRight className="ml-2" />
                    </Button>
                  </form>
                  <div className='mt-6'>
                    <p className='text-sm text-muted-foreground mb-3'>Or try a popular topic:</p>
                    <div className='flex flex-wrap gap-2'>
                      {popularTopics.map(popular => (
                        <Button 
                          key={popular.name} 
                          variant="outline" 
                          size="sm" 
                          onClick={() => router.push(`/quiz?topic=${encodeURIComponent(popular.name)}`)}>
                          <popular.icon className="mr-2 h-4 w-4" />
                          {popular.name}
                        </Button>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
            <div className="relative h-64 md:h-[500px] rounded-lg overflow-hidden shadow-2xl order-first md:order-last">
              {heroImage && (
                <Image
                  src={heroImage.imageUrl}
                  alt={heroImage.description}
                  fill
                  style={{ objectFit: 'cover' }}
                  priority
                  data-ai-hint={heroImage.imageHint}
                  className='rounded-xl'
                />
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
