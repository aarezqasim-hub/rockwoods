import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Progress } from '@/src/components/ui/progress';
import { Badge } from '@/src/components/ui/badge';
import { Skeleton } from '@/src/components/ui/skeleton';
import { Clock, ChevronLeft, ChevronRight, Flag } from 'lucide-react';
import { useAuth } from '@/src/hooks/use-auth';
import { useToast } from '@/src/components/ui/use-toast';
import { apiClient } from '@/src/lib/api-client';

interface TestQuestion {
  id: string;
  text: string;
  options: string[];
  correct_answer: string;
  points: number;
  order_index: number;
  type: string;
}

interface TestData {
  id: string;
  title: string;
  description?: string;
  duration: number;
  settings: {
    shuffle_questions: boolean;
    shuffle_options: boolean;
    show_results: boolean;
    allow_review: boolean;
    max_attempts: number;
  };
  questions: TestQuestion[];
}

interface TestAttempt {
  id: string;
  status: string;
  total_score: number;
}

export default function TestTaking() {
  const router = useRouter();
  const { testId } = router.query;
  const { profile } = useAuth();
  const { toast } = useToast();
  
  const [test, setTest] = useState<TestData | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState<TestAttempt | null>(null);
  const [shuffledQuestions, setShuffledQuestions] = useState<TestQuestion[]>([]);
  const [shuffledOptions, setShuffledOptions] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (testId && profile?.user_id) {
      fetchTest();
    }
  }, [testId, profile]);

  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && test) {
      handleSubmit();
    }
  }, [timeLeft, test]);

  // Auto-save answers every 30 seconds
  useEffect(() => {
    const autoSaveInterval = setInterval(() => {
      if (Object.keys(answers).length > 0 && test) {
        localStorage.setItem(`test_${test.id}_answers`, JSON.stringify(answers));
        localStorage.setItem(`test_${test.id}_timestamp`, Date.now().toString());
      }
    }, 30000); // 30 seconds

    return () => clearInterval(autoSaveInterval);
  }, [answers, test]);

  // Load saved answers on component mount
  useEffect(() => {
    if (test) {
      const savedAnswers = localStorage.getItem(`test_${test.id}_answers`);
      const savedTimestamp = localStorage.getItem(`test_${test.id}_timestamp`);

      if (savedAnswers && savedTimestamp) {
        const timeDiff = Date.now() - parseInt(savedTimestamp);
        // Only load if saved within last 2 hours
        if (timeDiff < 2 * 60 * 60 * 1000) {
          setAnswers(JSON.parse(savedAnswers));
          toast({ title: 'Previous answers restored', description: 'Your saved progress has been loaded.' });
        }
      }
    }
  }, [test]);

  const fetchTest = async () => {
    try {
      // Fetch test data from API with proper JWT authentication
      const testData = await apiClient.tests.take(testId as string);
      setTest(testData);
      
      // Process questions
      let questionsToUse = testData.questions || [];

      // Shuffle questions if enabled
      if (testData.settings?.shuffle_questions) {
        questionsToUse = questionsToUse.sort(() => Math.random() - 0.5);
      }

      // Shuffle options if enabled (only for MCQ)
      const optionsMap: Record<string, string[]> = {};
      questionsToUse.forEach((q: any) => {
        if (q.type === 'MCQ' && q.question?.options) {
          const options = Array.isArray(q.question.options) ? q.question.options : [];
          if (testData.settings?.shuffle_options) {
            optionsMap[q.question.id] = [...options].sort(() => Math.random() - 0.5);
          } else {
            optionsMap[q.question.id] = options;
          }
        } else {
          optionsMap[q.question?.id || q.id] = [];
        }
      });

      setShuffledQuestions(questionsToUse.map((q: any) => ({
        id: q.question?.id || q.id,
        text: q.question?.text || q.text,
        type: q.question?.type || q.type,
        options: q.question?.options || q.options || [],
        correct_answer: q.question?.correct_answer || q.correct_answer,
        points: q.points || q.question?.points || 1,
        order_index: q.order_index || 0
      })));
      setShuffledOptions(optionsMap);
      setTimeLeft((testData.duration || 30) * 60);
      setLoading(false);
    } catch (error) {

      toast({ title: 'Error loading test', variant: 'destructive' });
      setLoading(false);
    }
  };

  const handleAnswerSelect = (questionId: string, answer: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const handleSubmit = async () => {
    if (!test || !profile?.user_id) return;

    try {
      // Auto-grade the answers
      let totalScore = 0;
      let maxScore = 0;
      const gradedAnswers: any[] = [];

      shuffledQuestions.forEach((question, index) => {
        const studentAnswer = answers[question.id];
        const correctAnswer = question.correct_answer;
        let isCorrect = false;
        let pointsEarned = 0;

        // Type-specific grading
        if (question.type === 'MCQ') {
          isCorrect = studentAnswer === correctAnswer;
        } else if (question.type === 'TRUE_FALSE') {
          isCorrect = studentAnswer === correctAnswer;
        } else if (question.type === 'SHORT_ANSWER') {
          // For now, exact match (case-insensitive)
          isCorrect = studentAnswer?.toLowerCase().trim() === correctAnswer.toLowerCase().trim();
        }

        pointsEarned = isCorrect ? question.points : 0;
        totalScore += pointsEarned;
        maxScore += question.points;

        gradedAnswers.push({
          question_id: question.id,
          answer: studentAnswer || null,
          is_correct: isCorrect,
          points: pointsEarned
        });
      });

      const percentage = Math.round((totalScore / maxScore) * 100);

      // Show results if enabled
      if (test.settings.show_results) {
        toast({
          title: `Test Submitted Successfully!`,
          description: `Score: ${totalScore}/${maxScore} (${percentage}%)`,
        });

        // Navigate to results page (we'll create this)
        setTimeout(() => {
          router.push(`/test-results?testId=${test.id}&score=${totalScore}&maxScore=${maxScore}&percentage=${percentage}`);
        }, 2000);
      } else {
        toast({
          title: `Test Submitted Successfully!`,
          description: `Your responses have been recorded.`,
        });
        router.push('/');
      }

    } catch (error) {
      toast({
        title: 'Error submitting test',
        description: 'Please try again',
        variant: 'destructive'
      });
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = shuffledQuestions.length > 0 ? ((currentQuestion + 1) / shuffledQuestions.length) * 100 : 0;
  const currentQ = shuffledQuestions[currentQuestion];

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        {/* Header Skeleton */}
        <div className="sticky top-0 bg-card border-b p-4 z-10">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <Skeleton className="h-6 w-48 mb-2" />
              <Skeleton className="h-4 w-32" />
            </div>
            <div className="flex items-center gap-3">
              <Skeleton className="h-6 w-20" />
            </div>
          </div>
          <Skeleton className="h-2 w-full mt-3" />
        </div>

        {/* Question Skeleton */}
        <div className="p-4">
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-64 mb-2" />
              <Skeleton className="h-5 w-24" />
            </CardHeader>
            <CardContent className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 p-4 border rounded-lg">
                  <Skeleton className="h-6 w-6 rounded-full" />
                  <Skeleton className="h-4 flex-1" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Navigation Skeleton */}
        <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-9 w-20" />
            <div className="flex gap-2">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-8 w-8 rounded-full" />
              ))}
            </div>
            <Skeleton className="h-9 w-24" />
          </div>
        </div>

        {/* Bottom padding for fixed navigation */}
        <div className="h-20"></div>
      </div>
    );
  }
  if (!test) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h2 className="text-xl font-semibold mb-2">Test not found</h2>
        <p className="text-muted-foreground">The test you're looking for doesn't exist or has been removed.</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 bg-card border-b p-4 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-semibold text-lg">{test.title}</h1>
            <p className="text-sm text-muted-foreground">
              Question {currentQuestion + 1} of {shuffledQuestions.length}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant={timeLeft < 300 ? "destructive" : "outline"} className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatTime(timeLeft)}
            </Badge>
          </div>
        </div>
        <Progress value={progress} className="mt-3 h-2" />
      </div>

      {/* Question */}
      <div className="p-4">
        {currentQ && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {currentQ.text}
              </CardTitle>
              <Badge variant="outline" className="w-fit">
                {currentQ.points} point{currentQ.points !== 1 ? 's' : ''}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              {currentQ.type === 'MCQ' && shuffledOptions[currentQ?.id]?.map((option: any, index: any) => {
                const optionLetter = String.fromCharCode(65 + index); // A, B, C, D
                const isSelected = answers[currentQ.id] === optionLetter;

                return (
                  <button
                    key={index}
                    onClick={() => handleAnswerSelect(currentQ.id, optionLetter)}
                    className={`w-full p-4 text-left border rounded-lg transition-all ${
                      isSelected
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-border hover:bg-accent'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-sm font-medium ${
                        isSelected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-muted-foreground'
                      }`}>
                        {optionLetter}
                      </div>
                      <span>{option}</span>
                    </div>
                  </button>
                );
              })}
              
              {currentQ.type === 'TRUE_FALSE' && (
                <div className="space-y-3">
                  {['true', 'false'].map((option) => {
                    const isSelected = answers[currentQ.id] === option;
                    return (
                      <button
                        key={option}
                        onClick={() => handleAnswerSelect(currentQ.id, option)}
                        className={`w-full p-4 text-left border rounded-lg transition-all ${
                          isSelected
                            ? 'border-primary bg-primary/5 text-primary'
                            : 'border-border hover:bg-accent'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-sm font-medium ${
                            isSelected
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-muted-foreground'
                          }`}>
                            {option === 'true' ? 'T' : 'F'}
                          </div>
                          <span className="capitalize">{option}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
              
              {currentQ.type === 'SHORT_ANSWER' && (
                <div className="space-y-3">
                  <textarea
                    value={answers[currentQ.id] || ''}
                    onChange={(e) => handleAnswerSelect(currentQ.id, e.target.value)}
                    placeholder="Type your answer here..."
                    className="w-full p-4 border rounded-lg min-h-[120px] resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <p className="text-sm text-muted-foreground">
                    Characters: {(answers[currentQ.id] || '').length}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-4">
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
            disabled={currentQuestion === 0}
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Previous
          </Button>

          <div className="flex gap-2">
            {shuffledQuestions.map((question: any, index: any) => (
              <button
                key={question.id}
                onClick={() => setCurrentQuestion(index)}
                className={`w-8 h-8 rounded-full text-xs font-medium transition-colors ${
                  index === currentQuestion
                    ? 'bg-primary text-primary-foreground'
                    : answers[question.id] && answers[question.id].trim()
                    ? 'bg-green-100 text-green-800'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {index + 1}
              </button>
            ))}
          </div>

          {currentQuestion === shuffledQuestions.length - 1 ? (
            <Button onClick={handleSubmit} className="bg-green-600 hover:bg-green-700">
              <Flag className="h-4 w-4 mr-1" />
              Submit Test
            </Button>
          ) : (
            <Button
              onClick={() => setCurrentQuestion(Math.min(shuffledQuestions.length - 1, currentQuestion + 1))}
            >
              Next
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          )}
        </div>
      </div>

      {/* Bottom padding for fixed navigation */}
      <div className="h-20"></div>
    </div>
  );
}