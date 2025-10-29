import { useState, useEffect } from 'react';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/src/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/src/components/ui/table';
import { Badge } from '@/src/components/ui/badge';
import { Skeleton } from '@/src/components/ui/skeleton';
import { Users, Save, RefreshCw } from 'lucide-react';
import { useToast } from '@/src/components/ui/use-toast';
import { useAssignmentWorkflow } from '@/src/hooks/use-assignment-workflow';
import { useCreateAssignment } from '@/src/hooks/use-admin-assignments';

export default function AssignmentWorkflow() {
  const [selectedClass, setSelectedClass] = useState<any>(null);
  const [selectedSection, setSelectedSection] = useState<string>('');
  const [subjectTeachers, setSubjectTeachers] = useState<Record<string, string>>({});
  const { toast } = useToast();

  const { data, isLoading } = useAssignmentWorkflow();
  const createAssignmentMutation = useCreateAssignment();

  const sections = data?.sections || [];
  const classes = data?.classes || [];
  const assignments = data?.assignments || [];
  const teachers = data?.teachers || [];

  useEffect(() => {
    if (selectedSection) {
      const section = sections.find(s => s.id === selectedSection);
      if (section?.class_id) {
        const cls = classes.find(c => c.id === section.class_id);
        setSelectedClass(cls || null);
      }
      
      // Populate current assignments
      const sectionAssignments = assignments.filter((a: any) => a.section_id === selectedSection);
      const currentAssignments: Record<string, string> = {};
      sectionAssignments.forEach((assignment: any) => {
        currentAssignments[assignment.subject_name] = assignment.teacher_id;
      });
      setSubjectTeachers(currentAssignments);
    }
  }, [selectedSection, sections, classes, assignments]);

  const handleTeacherChange = (subjectName: string, teacherId: string) => {
    setSubjectTeachers(prev => ({
      ...prev,
      [subjectName]: teacherId === 'none' ? '' : teacherId
    }));
  };

  const handleSaveAssignments = async () => {
    if (!selectedSection) return;

    try {
      const selectedSectionData = sections.find(s => s.id === selectedSection);
      if (!selectedSectionData?.class_id) {
        toast({ title: 'Section must be assigned to a class first', variant: 'destructive' });
        return;
      }
      
      const newAssignments = Object.entries(subjectTeachers)
        .filter(([_, teacherId]: any) => teacherId)
        .map(([subjectName, teacherId]: any) => ({
          class_id: selectedSectionData.class_id,
          section_id: selectedSection,
          subject_name: subjectName,
          teacher_id: teacherId
        }));

      await Promise.all(
        newAssignments.map(assignment =>
          createAssignmentMutation.mutateAsync(assignment)
        )
      );

      toast({ title: 'Assignments saved successfully' });
    } catch (error) {
      toast({ title: 'Error saving assignments', variant: 'destructive' });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-8 w-48 rounded" style={{ backgroundColor: '#393E46' }}></div>
            <div className="h-4 w-64 rounded" style={{ backgroundColor: '#393E46' }}></div>
          </div>
          <div className="h-9 w-32 rounded" style={{ backgroundColor: '#393E46' }}></div>
        </div>

        <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
          <CardHeader>
            <div className="h-6 w-48 rounded" style={{ backgroundColor: '#222831' }}></div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="h-4 w-32 mb-2 rounded" style={{ backgroundColor: '#222831' }}></div>
              <div className="h-10 w-full rounded" style={{ backgroundColor: '#222831' }}></div>
            </div>

            <div className="flex items-center justify-between">
              <div className="h-6 w-40 rounded" style={{ backgroundColor: '#222831' }}></div>
              <div className="h-8 w-20 rounded" style={{ backgroundColor: '#222831' }}></div>
            </div>

            {/* Desktop Table Skeleton */}
            <div className="hidden md:block">
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4 font-medium text-sm">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-16" />
                </div>
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="grid grid-cols-3 gap-4 p-4 border rounded">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-6 w-20" />
                  </div>
                ))}
              </div>
            </div>

            {/* Mobile Cards Skeleton */}
            <div className="md:hidden space-y-4">
              {[...Array(4)].map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Skeleton className="h-5 w-24" />
                        <Skeleton className="h-6 w-20" />
                      </div>
                      <Skeleton className="h-10 w-full" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6" style={{ backgroundColor: '#222831', minHeight: '100vh', padding: '24px' }}>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" style={{ color: '#EEEEEE' }}>Teacher Assignments</h1>
          <p style={{ color: '#EEEEEE', opacity: 0.7 }}>Assign teachers to subjects within sections</p>
        </div>
        <Button onClick={handleSaveAssignments} disabled={!selectedSection} className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
          <Save className="mr-2 h-4 w-4" />
          Save Assignments
        </Button>
      </div>

      <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2" style={{ color: '#EEEEEE' }}>
            <Users className="h-5 w-5" style={{ color: '#00ADB5' }} />
            Assignment Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block" style={{ color: '#EEEEEE' }}>Select Section</label>
            <Select value={selectedSection} onValueChange={setSelectedSection}>
              <SelectTrigger style={{ backgroundColor: '#222831', color: '#EEEEEE', borderColor: '#393E46' }}>
                <SelectValue placeholder="Choose a section to configure" />
              </SelectTrigger>
              <SelectContent style={{ backgroundColor: '#393E46', color: '#EEEEEE', borderColor: '#222831' }}>
                {sections.map((section: any) => (
                  <SelectItem key={section.id} value={section.id} style={{ color: '#EEEEEE' }}>
                    {section.name} - {section.grade}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedSection && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium" style={{ color: '#EEEEEE' }}>Subject-Teacher Assignments</h3>
                <Badge variant="outline" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE', borderColor: '#00ADB5' }}>
                  {Object.values(subjectTeachers).filter(Boolean).length} / {selectedClass?.subjects?.length || 0} assigned
                </Badge>
              </div>

              {!selectedClass?.subjects?.length && (
                <div className="text-center py-8">
                  <p style={{ color: '#EEEEEE', opacity: 0.7 }}>No subjects found for this section's class.</p>
                </div>
              )}

              {(selectedClass?.subjects?.length || 0) > 0 && (
                <div>
                  {/* Desktop Table */}
                  <div className="hidden md:block">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Subject</TableHead>
                          <TableHead>Assigned Teacher</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedClass?.subjects?.map((subject: any) => {
                          return (
                            <TableRow key={subject}>
                              <TableCell className="font-medium">{subject}</TableCell>
                              <TableCell>
                                <Select
                                  value={subjectTeachers[subject] || ''}
                                  onValueChange={(value) => handleTeacherChange(subject, value)}
                                >
                                  <SelectTrigger style={{ backgroundColor: '#222831', color: '#EEEEEE', borderColor: '#393E46' }}>
                                    <SelectValue placeholder="Select teacher" />
                                  </SelectTrigger>
                                  <SelectContent style={{ backgroundColor: '#393E46', color: '#EEEEEE', borderColor: '#222831' }}>
                                    <SelectItem value="none" style={{ color: '#EEEEEE' }}>No teacher assigned</SelectItem>
                                    {teachers.map((teacher: any) => (
                                      <SelectItem key={teacher.user_id} value={teacher.user_id} style={{ color: '#EEEEEE' }}>
                                        {teacher.first_name} {teacher.last_name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </TableCell>
                              <TableCell>
                                {subjectTeachers[subject] ? (
                                  <Badge variant="default" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>Assigned</Badge>
                                ) : (
                                  <Badge variant="secondary" style={{ backgroundColor: '#393E46', color: '#EEEEEE' }}>Unassigned</Badge>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="md:hidden space-y-4">
                    {selectedClass?.subjects?.map((subject: any) => (
                      <Card key={subject} className="border-0" style={{ backgroundColor: '#222831' }}>
                        <CardContent className="p-4">
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <h3 className="font-medium">{subject}</h3>
                              {subjectTeachers[subject] ? (
                                <Badge variant="default" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>Assigned</Badge>
                              ) : (
                                <Badge variant="secondary" style={{ backgroundColor: '#393E46', color: '#EEEEEE' }}>Unassigned</Badge>
                              )}
                            </div>
                            <Select
                              value={subjectTeachers[subject] || ''}
                              onValueChange={(value) => handleTeacherChange(subject, value)}
                            >
                              <SelectTrigger style={{ backgroundColor: '#222831', color: '#EEEEEE', borderColor: '#393E46' }}>
                                <SelectValue placeholder="Select teacher" />
                              </SelectTrigger>
                              <SelectContent style={{ backgroundColor: '#393E46', color: '#EEEEEE', borderColor: '#222831' }}>
                                <SelectItem value="none" style={{ color: '#EEEEEE' }}>No teacher assigned</SelectItem>
                                {teachers.map((teacher: any) => (
                                  <SelectItem key={teacher.user_id} value={teacher.user_id} style={{ color: '#EEEEEE' }}>
                                    {teacher.first_name} {teacher.last_name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}