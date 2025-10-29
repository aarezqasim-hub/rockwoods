import { useState } from 'react';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { Badge } from '@/src/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/src/components/ui/table';
import { Skeleton } from '@/src/components/ui/skeleton';
import { BookOpen, Plus, X, Trash2 } from 'lucide-react';
import { useToast } from '@/src/components/ui/use-toast';
import { useAdminClasses, useCreateClass, useDeleteClass } from '@/src/hooks/use-admin-classes';

export default function ClassManagement() {
  const [newClass, setNewClass] = useState({ name: '', subjects: [''] });
  const { toast } = useToast();
  
  const { data: classes = [], isLoading } = useAdminClasses();
  const createClassMutation = useCreateClass();
  const deleteClassMutation = useDeleteClass();

  const addSubjectField = () => {
    setNewClass(prev => ({ ...prev, subjects: [...prev.subjects, ''] }));
  };

  const updateSubject = (index: number, value: string) => {
    setNewClass(prev => ({
      ...prev,
      subjects: prev?.subjects?.map((s: any, i: any) => i === index ? value : s)
    }));
  };

  const removeSubject = (index: number) => {
    setNewClass(prev => ({
      ...prev,
      subjects: prev.subjects.filter((_, i: any) => i !== index)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const subjects = newClass.subjects.filter(s => s.trim());
    
    if (!newClass.name.trim() || subjects.length === 0) {
      toast({ title: 'Please fill all fields', variant: 'destructive' });
      return;
    }

    try {
      await createClassMutation.mutateAsync({
        name: `Grade ${newClass.name.trim()}`,
        subjects
      });
      toast({ title: 'Class created successfully' });
      setNewClass({ name: '', subjects: [''] });
    } catch (error) {
      toast({ title: 'Error creating class', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete ${name}? This will delete all related sections and data.`)) return;
    
    try {
      await deleteClassMutation.mutateAsync(id);
      toast({ title: 'Class deleted successfully' });
    } catch (error) {
      toast({ title: 'Error deleting class', variant: 'destructive' });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="h-8 w-48 rounded" style={{ backgroundColor: '#393E46' }}></div>
          <div className="h-4 w-64 rounded" style={{ backgroundColor: '#393E46' }}></div>
        </div>

        <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
          <CardHeader>
            <div className="h-6 w-32 rounded" style={{ backgroundColor: '#222831' }}></div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="h-4 w-24 rounded" style={{ backgroundColor: '#222831' }}></div>
              <div className="h-10 w-full rounded" style={{ backgroundColor: '#222831' }}></div>
            </div>
            <div className="space-y-2">
              <div className="h-4 w-20 rounded" style={{ backgroundColor: '#222831' }}></div>
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex gap-2">
                    <div className="h-10 flex-1 rounded" style={{ backgroundColor: '#222831' }}></div>
                    <div className="h-10 w-10 rounded" style={{ backgroundColor: '#222831' }}></div>
                  </div>
                ))}
              </div>
              <div className="h-9 w-32 rounded" style={{ backgroundColor: '#222831' }}></div>
            </div>
            <div className="h-10 w-full rounded" style={{ backgroundColor: '#222831' }}></div>
          </CardContent>
        </Card>

        <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
          <CardHeader>
            <div className="h-6 w-32 rounded" style={{ backgroundColor: '#222831' }}></div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="flex items-center justify-between p-4 rounded" style={{ backgroundColor: '#222831' }}>
                  <div className="h-4 w-32 rounded" style={{ backgroundColor: '#393E46' }}></div>
                  <div className="flex gap-1">
                    {[...Array(3)].map((_, j) => (
                      <div key={j} className="h-5 w-16 rounded" style={{ backgroundColor: '#393E46' }}></div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold" style={{ color: '#EEEEEE' }}>Class Management</h1>
        <p style={{ color: '#EEEEEE', opacity: 0.7 }}>Create classes with their subjects</p>
      </div>

      <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2" style={{ color: '#EEEEEE' }}>
            <Plus className="h-5 w-5" style={{ color: '#00ADB5' }} />
            Create New Class
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block" style={{ color: '#EEEEEE' }}>Class Name</label>
              <Input
                type="number"
                min="1"
                max="12"
                placeholder="e.g., 5, 10"
                value={newClass.name}
                onChange={(e) => setNewClass(prev => ({ ...prev, name: e.target.value }))}
                className="border-0"
                style={{ backgroundColor: '#222831', color: '#EEEEEE' }}
              />
            </div>
            
            <div>
              <label className="text-sm font-medium mb-2 block" style={{ color: '#EEEEEE' }}>Subjects</label>
              <div className="space-y-2">
                {newClass?.subjects?.map((subject: any, index: any) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      placeholder="Subject name"
                      value={subject}
                      onChange={(e) => updateSubject(index, e.target.value)}
                      className="border-0"
                      style={{ backgroundColor: '#222831', color: '#EEEEEE' }}
                    />
                    {newClass?.subjects?.length || 0 > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => removeSubject(index)}
                        className="border-0"
                        style={{ backgroundColor: '#222831', color: '#EEEEEE' }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
                <Button type="button" variant="outline" onClick={addSubjectField} className="border-0" style={{ backgroundColor: '#222831', color: '#EEEEEE' }}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Subject
                </Button>
              </div>
            </div>

            <Button type="submit" className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>Create Class</Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2" style={{ color: '#EEEEEE' }}>
            <BookOpen className="h-5 w-5" style={{ color: '#00ADB5' }} />
            Existing Classes
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Desktop Table */}
          <div className="hidden md:block">
            <div className="space-y-2">
              {classes.map((cls: any) => (
                <div key={cls.id} className="flex items-center justify-between p-4 rounded" style={{ backgroundColor: '#222831' }}>
                  <div className="flex-1">
                    <h3 className="font-medium mb-2" style={{ color: '#EEEEEE' }}>{cls.name}</h3>
                    <div className="flex flex-wrap gap-1">
                      {cls?.subjects?.map((subject: any, index: any) => (
                        <Badge key={index} className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
                          {subject}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => handleDelete(cls.id, cls.name)}
                    className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-4">
            {classes.map((cls: any) => (
              <div key={cls.id} className="p-4 rounded" style={{ backgroundColor: '#222831' }}>
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-medium" style={{ color: '#EEEEEE' }}>{cls.name}</h3>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => handleDelete(cls.id, cls.name)}
                    className="text-red-400 hover:text-red-300 hover:bg-red-900/20 -mt-1"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {cls?.subjects?.map((subject: any, index: any) => (
                    <Badge key={index} className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
                      {subject}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}