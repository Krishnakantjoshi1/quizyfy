'use client';

import { useState, useEffect, useCallback, useTransition, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle, Check, Loader2, Send, ChevronRight, X, Sparkles } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { generateQuizQuestion } from '@/ai/flows/generate-quiz-questions';
import { generateExplanation } from '@/ai/flows/generate-explanation';
import { saveQuizAttempt } from '@/lib/mutations';
import type { QuizQuestion, QuizAttempt, Quiz } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { Separator } from '@/components/ui/separator';

const TOTAL_QUESTIONS = process.env.NEXT_PUBLIC_TOTAL_QUESTIONS ? parseInt(process.env.NEXT_PUBLIC_TOTAL_QUESTIONS, 10) : 2;

const QuestionSkeleton = () => (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-1/2 mt-2" />
      </CardHeader>
      <CardContent className="space-y-4 pt-6">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </CardContent>
      <CardFooter>
        <Skeleton className="h-12 w-40" />
      </CardFooter>
    </Card>
  );

function QuizComponent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const topic = searchParams.get('topic');
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [isGeneratingExplanation, setIsGeneratingExplanation] = useState(false);
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();


  const [quizState, setQuizState] = useState<'loading' | 'active' | 'feedback' | 'finished' | 'error'>('loading');
  const [currentQuestion, setCurrentQuestion] = useState<QuizQuestion | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [questionNumber, setQuestionNumber] = useState(1);
  const [score, setScore] = useState(0);
  const [quizHistory, setQuizHistory] = useState<QuizAttempt[]>([]);
  const [askedQuestions, setAskedQuestions] = useState<string[]>([]);
  const [quizId, setQuizId] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);


  useEffect(() => {
    if (!isUserLoading && !user) {
      initiateAnonymousSignIn(auth);
    }
  }, [user, isUserLoading, auth]);

  const fetchNextQuestion = useCallback(async (history: QuizAttempt[]) => {
    setQuizState('loading');
    setSelectedAnswer(null);
    setExplanation(null);

    let performanceSummary = `This is the first question of the quiz. Please provide a medium-difficulty question${topic ? ` on the topic of ${topic}` : ' on a popular topic like science, history, or geography'}.`;

    if (history.length > 0) {
      const lastAttempt = history[history.length - 1];
      performanceSummary = `The user has answered ${history.length} question(s). The last question on topic '${lastAttempt.questionData.topic}' with difficulty '${lastAttempt.questionData.difficulty}' was answered ${lastAttempt.isCorrect ? 'correctly' : 'incorrectly'}. Please generate a new question that adapts to this performance. ${topic ? `The quiz topic is '${topic}'.` : ''}`;
    }

    try {
      const newQuestion = await generateQuizQuestion({
        userPerformance: performanceSummary,
        topic: topic || undefined,
        askedQuestions: askedQuestions,
      });

      if (!newQuestion) {
        throw new Error("Failed to generate a question.");
      }
       if (!newQuestion.options.includes(newQuestion.answer)) {
        const randomIndex = Math.floor(Math.random() * (newQuestion.options.length + 1));
        newQuestion.options.splice(randomIndex, 0, newQuestion.answer);
        if(newQuestion.options.length > 4) {
            newQuestion.options.pop();
        }
    }

      setCurrentQuestion(newQuestion);
      setAskedQuestions(prev => [...prev, newQuestion.question]);
      setQuizState('active');
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Error Generating Question',
        description: 'Failed to load the next question. Please try again.',
      });
      setQuizState('error');
    }
  }, [toast, askedQuestions, topic]);

  useEffect(() => {
    if(user && !currentQuestion) {
        fetchNextQuestion(quizHistory);
    }
  }, [user, currentQuestion, fetchNextQuestion, quizHistory]);

  const handleFinishQuiz = useCallback(async (currentHistory: QuizAttempt[], finalScore: number) => {
    if (!user || !firestore) return;
  
    const quizData: Omit<Quiz, 'id' | 'startTime' | 'endTime'> = {
        userId: user.uid,
        score: finalScore,
        totalQuestions: TOTAL_QUESTIONS,
        attempts: currentHistory,
      };
  
    try {
        const savedQuizId = await saveQuizAttempt(firestore, user.uid, quizData);
        setQuizId(savedQuizId);
        localStorage.setItem('quizResults', JSON.stringify({ attempts: currentHistory, quizId: savedQuizId }));
        setQuizState('finished');
      } catch (error) {
        console.error('Failed to save quiz attempt', error);
        toast({
          variant: 'destructive',
          title: 'Error Saving Results',
          description: 'Could not save your quiz results. Please try again.',
        });
      }
  }, [user, toast, firestore]);

  const handleSubmit = () => {
    if (!selectedAnswer || !currentQuestion) return;

    startTransition(() => {
      const isCorrect = selectedAnswer.localeCompare(currentQuestion.answer, undefined, { sensitivity: 'base' }) === 0;
      let newScore = score;
      if (isCorrect) {
        newScore = score + 1;
        setScore(newScore);
      }

      const newAttempt: QuizAttempt = {
        questionData: currentQuestion,
        userAnswer: selectedAnswer,
        isCorrect,
      };
      const updatedHistory = [...quizHistory, newAttempt];
      setQuizHistory(updatedHistory);
      
      if (questionNumber >= TOTAL_QUESTIONS) {
        handleFinishQuiz(updatedHistory, newScore);
      } else {
        setQuizState('feedback');
      }
    });
  };

  const handleNextQuestion = () => {
    setQuestionNumber(prev => prev + 1);
    fetchNextQuestion(quizHistory);
  };
  
  const handleShowResults = () => {
    router.push('/quiz/results');
  };

  useEffect(() => {
    if (quizState === 'feedback' && currentQuestion && selectedAnswer && !explanation) {
      const generate = async () => {
        setIsGeneratingExplanation(true);
        try {
          const result = await generateExplanation({
            question: currentQuestion.question,
            answer: currentQuestion.answer,
            userAnswer: selectedAnswer,
            options: currentQuestion.options,
          });
          setExplanation(result.explanation);
        } catch (error) {
          console.error("Error generating explanation:", error);
          setExplanation("Sorry, we couldn't generate an explanation at this time.");
        } finally {
          setIsGeneratingExplanation(false);
        }
      };
      generate();
    }
  }, [quizState, currentQuestion, selectedAnswer, explanation]);


  if (isUserLoading || quizState === 'loading') {
    return (
        <div className="flex flex-col min-h-screen bg-muted/20">
          <SiteHeader />
          <main className="flex-1 flex flex-col items-center justify-center p-4 md:p-6">
            <QuestionSkeleton />
          </main>
        </div>
    );
  }

  const getOptionClass = (option: string) => {
    if (quizState !== 'feedback' && quizState !== 'finished') return '';
    const isCorrectAnswer = option.localeCompare(currentQuestion?.answer || '', undefined, { sensitivity: 'base' }) === 0;
    const isSelectedAnswer = option.localeCompare(selectedAnswer || '', undefined, { sensitivity: 'base' }) === 0;

    if (isCorrectAnswer) return 'border-green-500 ring-2 ring-green-500 bg-green-500/10';
    if (isSelectedAnswer && !isCorrectAnswer) return 'border-destructive ring-2 ring-destructive bg-destructive/10';
    return 'border-muted';
  };

  const progress = (questionNumber / TOTAL_QUESTIONS) * 100;
  const lastAttempt = quizHistory.length > 0 ? quizHistory[quizHistory.length - 1] : null;


  return (
    <div className="flex flex-col min-h-screen bg-muted/20">
      <SiteHeader />
      <main className="flex-1 flex flex-col items-center justify-center p-4 md:p-6">
        {quizState === 'error' && (
          <Card className="w-full max-w-2xl mx-auto">
            <CardHeader className="items-center text-center">
                <AlertTriangle className="h-12 w-12 text-destructive" />
                <CardTitle>An Error Occurred</CardTitle>
                <CardDescription>We couldn't fetch a new question. Please try again.</CardDescription>
            </CardHeader>
            <CardFooter className="justify-center">
                <Button onClick={() => fetchNextQuestion(quizHistory)}>Try Again</Button>
            </CardFooter>
          </Card>
        )}

        {(quizState === 'active' || quizState === 'feedback' || quizState === 'finished') && currentQuestion && (
          <div className="w-full max-w-2xl mx-auto flex flex-col gap-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Question {questionNumber} of {TOTAL_QUESTIONS}</span>
                <span className="font-semibold">Score: {score}</span>
              </div>
              <Progress value={progress} />
            </div>

            <Card className="w-full max-w-2xl mx-auto animate-in fade-in-50 duration-500">
              <CardHeader>
                <div className="flex justify-between items-start">
                    <CardTitle className="font-headline text-2xl mb-2">{topic ? topic : currentQuestion.topic}</CardTitle>
                    <Badge variant="outline" className="whitespace-nowrap">{currentQuestion.difficulty}</Badge>
                </div>
                <CardDescription className="text-lg pt-4">{currentQuestion.question}</CardDescription>
              </CardHeader>
              <CardContent>
                <RadioGroup
                  value={selectedAnswer ?? undefined}
                  onValueChange={setSelectedAnswer}
                  disabled={quizState === 'feedback' || quizState === 'finished'}
                  className="space-y-3"
                >
                  {currentQuestion.options.map((option, index) => (
                    <Label
                      key={index}
                      htmlFor={`option-${index}`}
                      className={cn(
                        "flex items-center gap-4 rounded-lg border p-4 cursor-pointer transition-all hover:bg-muted/50",
                        getOptionClass(option),
                        selectedAnswer === option && quizState === 'active' && "ring-2 ring-primary"
                      )}
                    >
                      <RadioGroupItem value={option} id={`option-${index}`} />
                      <span>{option}</span>
                      {(quizState === 'feedback' || quizState === 'finished') && (
                        <>
                          {option.localeCompare(currentQuestion.answer, undefined, { sensitivity: 'base' }) === 0 && <Check className="ml-auto h-5 w-5 text-green-500" />}
                          {option.localeCompare(selectedAnswer || '', undefined, { sensitivity: 'base' }) === 0 && option.localeCompare(currentQuestion.answer, undefined, { sensitivity: 'base' }) !== 0 && <X className="ml-auto h-5 w-5 text-destructive" />}
                        </>
                      )}
                    </Label>
                  ))}
                </RadioGroup>
              </CardContent>
              {(quizState === 'feedback' || quizState === 'finished') && (
                <CardContent>
                    <Separator className='my-4' />
                    <div className='flex items-center gap-2 text-lg'>
                        {lastAttempt?.isCorrect ? (
                            <Check className="h-6 w-6 text-green-500" /> 
                        ) : (
                            <X className="h-6 w-6 text-destructive" />
                        )}
                         <span className={cn(lastAttempt?.isCorrect ? "text-green-500" : "text-destructive", "font-semibold")}>
                            {lastAttempt?.isCorrect ? "Correct!" : "Incorrect"}
                        </span>
                    </div>
                    {isGeneratingExplanation && (
                        <div className='flex items-center gap-2 mt-4 text-muted-foreground'>
                            <Loader2 className="h-5 w-5 animate-spin" />
                            <p>Generating explanation...</p>
                        </div>
                    )}
                    {explanation && (
                        <div className='pt-4 text-foreground/80 space-y-2'>
                           <h3 className='font-bold flex items-center gap-2'><Sparkles className='h-5 w-5 text-accent' /> Explanation</h3>
                           <p className='whitespace-pre-wrap'>{explanation}</p>
                        </div>
                    )}
                </CardContent>
              )}
              <CardFooter className="flex-col sm:flex-row justify-end items-center gap-4">
                {quizState === 'active' && (
                  <Button size="lg" onClick={handleSubmit} disabled={!selectedAnswer || isPending} className='w-full sm:w-auto'>
                    {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                    Submit Answer
                  </Button>
                )}
                {quizState === 'feedback' && (
                    <Button size="lg" onClick={handleNextQuestion} className="bg-primary animate-in fade-in-0 duration-500">
                        Next Question
                        <ChevronRight className="ml-2 h-4 w-4" />
                    </Button>
                )}
                 {quizState === 'finished' && (
                  <Button size="lg" onClick={handleShowResults} className='w-full sm:w-auto' disabled={isPending}>
                    {isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      'Finish Quiz'
                    )}
                    <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                 )}
              </CardFooter>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}

export default function QuizPage() {
  return (
    <Suspense fallback={<QuestionSkeleton />}>
      <QuizComponent />
    </Suspense>
  )
}

    