import { Clock, Users, CheckCircle, AlertCircle } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Button } from "@/src/components/ui/button";
import { Badge } from "@/src/components/ui/badge";

interface TestCardProps {
  title: string;
  className: string;
  duration: number;
  totalQuestions: number;
  status: "not-started" | "in-progress" | "completed" | "graded";
  score?: number;
  dueDate?: string;
}

export function TestCard({ 
  title, 
  className, 
  duration, 
  totalQuestions, 
  status, 
  score, 
  dueDate 
}: TestCardProps) {
  const getStatusConfig = () => {
    switch (status) {
      case "completed":
        return {
          badge: { label: "Completed", variant: "secondary" as const },
          icon: CheckCircle,
          color: "text-success"
        };
      case "graded":
        return {
          badge: { label: "Graded", variant: "default" as const },
          icon: CheckCircle,
          color: "text-success"
        };
      case "in-progress":
        return {
          badge: { label: "In Progress", variant: "secondary" as const },
          icon: AlertCircle,
          color: "text-warning"
        };
      default:
        return {
          badge: { label: "Available", variant: "outline" as const },
          icon: Clock,
          color: "text-muted-foreground"
        };
    }
  };

  const statusConfig = getStatusConfig();
  const StatusIcon = statusConfig.icon;

  return (
    <Card className="group hover:shadow-soft transition-smooth">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg font-semibold group-hover:text-primary transition-smooth">
              {title}
            </CardTitle>
            <p className="text-sm text-muted-foreground">{className}</p>
          </div>
          <Badge variant={statusConfig.badge.variant}>
            <StatusIcon className="mr-1 h-3 w-3" />
            {statusConfig.badge.label}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="pb-3">
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            <span>{duration} min</span>
          </div>
          <div className="flex items-center gap-1">
            <Users className="h-4 w-4" />
            <span>{totalQuestions} questions</span>
          </div>
        </div>
        
        {score !== undefined && (
          <div className="mt-3 p-3 rounded-lg bg-success-light">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Score</span>
              <span className="text-lg font-bold text-success">{score}%</span>
            </div>
          </div>
        )}
        
        {dueDate && status === "not-started" && (
          <div className="mt-3 text-sm text-muted-foreground">
            Due: {dueDate}
          </div>
        )}
      </CardContent>
      
      <CardFooter>
        {status === "not-started" && (
          <Button className="w-full" variant="gradient">
            Start Test
          </Button>
        )}
        {status === "in-progress" && (
          <Button className="w-full" variant="warning">
            Continue Test
          </Button>
        )}
        {(status === "completed" || status === "graded") && (
          <Button className="w-full" variant="outline">
            View Results
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}