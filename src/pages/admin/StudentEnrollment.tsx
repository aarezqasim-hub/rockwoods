import { useState, useEffect } from 'react';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/src/components/ui/select';

import { Checkbox } from '@/src/components/ui/checkbox';
import { Badge } from '@/src/components/ui/badge';
import { Input } from '@/src/components/ui/input';
import { Skeleton } from '@/src/components/ui/skeleton';
import { UserPlus, Upload, Download, Search } from 'lucide-react';
import { useToast } from '@/src/components/ui/use-toast';
import { useEnrollmentWorkflow } from '@/src/hooks/use-enrollment-workflow';
import { useCreateEnrollment, useDeleteEnrollment } from '@/src/hooks/use-admin-enrollments';
import BulkStudentImport from '@/src/components/admin/BulkStudentImport';

export default function StudentEnrollment() {
  const [selectedSection, setSelectedSection] = useState<string>('');
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showBulkImport, setShowBulkImport] = useState(false);
  const { toast } = useToast();

  const { data, isLoading } = useEnrollmentWorkflow();
  const createEnrollmentMutation = useCreateEnrollment();
  const deleteEnrollmentMutation = useDeleteEnrollment();

  const sections = data?.sections || [];
  const students = data?.students || [];
  const allEnrollments = data?.enrollments || [];

  // Get enrollments for selected section
  const sectionEnrollments = allEnrollments.filter((e: any) => e.section_id === selectedSection);

  const getUnenrolledStudents = () => {
    return students.filter((student: any) =>
      !allEnrollments.some((e: any) => e.student_id === student.user_id) &&
      (searchTerm === '' ||
       `${student.first_name} ${student.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  };

  const handleStudentSelect = (studentId: string, checked: boolean) => {
    if (checked) {
      setSelectedStudents(prev => [...prev, studentId]);
    } else {
      setSelectedStudents(prev => prev.filter(id => id !== studentId));
    }
  };

  const handleEnrollStudents = async () => {
    if (!selectedSection || selectedStudents.length === 0) return;

    try {
      await Promise.all(
        selectedStudents.map(studentId =>
          createEnrollmentMutation.mutateAsync({
            section_id: selectedSection,
            student_id: studentId
          })
        )
      );

      toast({ title: `${selectedStudents.length} students enrolled successfully` });
      setSelectedStudents([]);
    } catch (error) {
      toast({ title: 'Error enrolling students', variant: 'destructive' });
    }
  };

  const handleUnenrollStudent = async (enrollmentId: string) => {
    if (!confirm('Are you sure you want to unenroll this student?')) return;

    try {
      await deleteEnrollmentMutation.mutateAsync(enrollmentId);
      toast({ title: 'Student unenrolled successfully' });
    } catch (error) {
      toast({ title: 'Error unenrolling student', variant: 'destructive' });
    }
  };

  const downloadTemplate = () => {
    const csvContent = "email\nstudent1@example.com\nstudent2@example.com\nstudent3@example.com";
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'student_bulk_import_template.csv';
    a.click();
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-8 w-48 rounded" style={{ backgroundColor: '#393E46' }}></div>
            <div className="h-4 w-64 rounded" style={{ backgroundColor: '#393E46' }}></div>
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-32 rounded" style={{ backgroundColor: '#393E46' }}></div>
            <div className="h-9 w-32 rounded" style={{ backgroundColor: '#393E46' }}></div>
          </div>
        </div>

        <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
          <CardHeader>
            <div className="h-6 w-48 rounded" style={{ backgroundColor: '#222831' }}></div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Skeleton className="h-4 w-32 mb-2" />
              <Skeleton className="h-10 w-full" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Available Students Skeleton */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-6 w-40" />
                  <Skeleton className="h-6 w-20" />
                </div>

                <div className="relative">
                  <Skeleton className="h-10 w-full" />
                </div>

                <div className="border rounded-lg max-h-96 overflow-y-auto">
                  <div className="space-y-2 p-4">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="flex items-center justify-between p-2">
                        <div className="flex items-center gap-2">
                          <Skeleton className="h-4 w-4" />
                          <Skeleton className="h-4 w-32" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <Skeleton className="h-10 w-full" />
              </div>

              {/* Enrolled Students Skeleton */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-6 w-40" />
                  <Skeleton className="h-6 w-20" />
                </div>

                <div className="border rounded-lg max-h-96 overflow-y-auto">
                  <div className="space-y-2 p-4">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="flex items-center justify-between p-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-8 w-20" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const unenrolledStudents = getUnenrolledStudents();

  return (
    <div className="space-y-6" style={{ backgroundColor: '#222831', minHeight: '100vh', padding: '24px' }}>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" style={{ color: '#EEEEEE' }}>Student Enrollment</h1>
          <p style={{ color: '#EEEEEE', opacity: 0.7 }}>Manage student enrollments in sections</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={downloadTemplate} className="border-0" style={{ backgroundColor: '#393E46', color: '#EEEEEE' }}>
            <Download className="mr-2 h-4 w-4" />
            CSV Template
          </Button>
          <Button variant="outline" onClick={() => setShowBulkImport(!showBulkImport)} className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
            <Upload className="mr-2 h-4 w-4" />
            Bulk Import
          </Button>
        </div>
      </div>

      {showBulkImport && <BulkStudentImport />}

      <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2" style={{ color: '#EEEEEE' }}>
            <UserPlus className="h-5 w-5" style={{ color: '#00ADB5' }} />
            Enrollment Management
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block" style={{ color: '#EEEEEE' }}>Select Section</label>
            <Select value={selectedSection} onValueChange={setSelectedSection}>
              <SelectTrigger style={{ backgroundColor: '#222831', color: '#EEEEEE', borderColor: '#393E46' }}>
                <SelectValue placeholder="Choose a section" />
              </SelectTrigger>
              <SelectContent style={{ backgroundColor: '#393E46', color: '#EEEEEE', borderColor: '#222831' }}>
                {(sections || []).map((section: any) => (
                  <SelectItem key={section.id} value={section.id} style={{ color: '#EEEEEE' }}>
                    {section.name} - {section.grade}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedSection && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Available Students */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium" style={{ color: '#EEEEEE' }}>Available Students</h3>
                  <Badge variant="outline" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE', borderColor: '#00ADB5' }}>{unenrolledStudents.length} available</Badge>
                </div>
                
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4" style={{ color: '#EEEEEE', opacity: 0.5 }} />
                  <Input
                    placeholder="Search students..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                    style={{ backgroundColor: '#222831', color: '#EEEEEE', borderColor: '#393E46' }}
                  />
                </div>

                <div className="rounded-lg max-h-96 overflow-y-auto" style={{ backgroundColor: '#222831', border: '1px solid #393E46' }}>
                  <div style={{ backgroundColor: '#393E46', padding: '12px', borderBottom: '1px solid #222831' }}>
                    <div className="grid grid-cols-12 gap-4">
                      <div className="col-span-2" style={{ color: '#EEEEEE', fontWeight: 600, fontSize: '14px' }}>Select</div>
                      <div className="col-span-10" style={{ color: '#EEEEEE', fontWeight: 600, fontSize: '14px' }}>Student Name</div>
                    </div>
                  </div>
                  <div>
                    {(unenrolledStudents || []).map((student: any) => (
                      <div key={student.user_id} className="grid grid-cols-12 gap-4 items-center" style={{ padding: '12px', borderBottom: '1px solid #393E46' }}>
                        <div className="col-span-2">
                          <Checkbox
                            checked={selectedStudents.includes(student.user_id)}
                            onCheckedChange={(checked) =>
                              handleStudentSelect(student.user_id, checked as boolean)
                            }
                          />
                        </div>
                        <div className="col-span-10" style={{ color: '#EEEEEE' }}>
                          {student.first_name} {student.last_name}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <Button 
                  onClick={handleEnrollStudents}
                  disabled={selectedStudents.length === 0}
                  className="w-full border-0"
                  style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}
                >
                  Enroll {selectedStudents.length} Student{selectedStudents.length !== 1 ? 's' : ''}
                </Button>
              </div>

              {/* Enrolled Students */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium" style={{ color: '#EEEEEE' }}>Enrolled Students</h3>
                  <Badge variant="default" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>{sectionEnrollments.length} enrolled</Badge>
                </div>

                <div className="rounded-lg max-h-96 overflow-y-auto" style={{ backgroundColor: '#222831', border: '1px solid #393E46' }}>
                  <div style={{ backgroundColor: '#393E46', padding: '12px', borderBottom: '1px solid #222831' }}>
                    <div className="grid grid-cols-12 gap-4">
                      <div className="col-span-5" style={{ color: '#EEEEEE', fontWeight: 600, fontSize: '14px' }}>Student Name</div>
                      <div className="col-span-4" style={{ color: '#EEEEEE', fontWeight: 600, fontSize: '14px' }}>Enrolled Date</div>
                      <div className="col-span-3" style={{ color: '#EEEEEE', fontWeight: 600, fontSize: '14px' }}>Action</div>
                    </div>
                  </div>
                  <div>
                    {sectionEnrollments.map((enrollment: any) => (
                      <div key={enrollment.id} className="grid grid-cols-12 gap-4 items-center" style={{ padding: '12px', borderBottom: '1px solid #393E46' }}>
                        <div className="col-span-5" style={{ color: '#EEEEEE' }}>
                          {enrollment.student?.first_name} {enrollment.student?.last_name}
                        </div>
                        <div className="col-span-4" style={{ color: '#EEEEEE', opacity: 0.7 }}>
                          {new Date(enrollment.enrolled_at).toLocaleDateString()}
                        </div>
                        <div className="col-span-3">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleUnenrollStudent(enrollment.id)}
                            style={{ color: '#EEEEEE', backgroundColor: 'transparent' }}
                          >
                            Unenroll
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}