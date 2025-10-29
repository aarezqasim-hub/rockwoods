import { useState } from 'react';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/src/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/src/components/ui/table';
import { Badge } from '@/src/components/ui/badge';
import { Plus, Edit, Trash2, Building } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/src/components/ui/select';
import { useToast } from '@/src/components/ui/use-toast';
import { Skeleton } from '@/src/components/ui/skeleton';
import { useAdminSections, useCreateSection, useDeleteSection } from '@/src/hooks/use-admin-sections';
import { useAdminClasses } from '@/src/hooks/use-admin-classes';

export default function SectionManagement() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<any>(null);
  const [formData, setFormData] = useState({ name: '', classId: '' });
  const { toast } = useToast();

  const { data: sections = [], isLoading: sectionsLoading } = useAdminSections();
  const { data: classes = [], isLoading: classesLoading } = useAdminClasses();
  const createSectionMutation = useCreateSection();
  const deleteSectionMutation = useDeleteSection();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingSection) {
        toast({ title: 'Update not implemented yet', variant: 'destructive' });
      } else {
        const selectedClass = classes.find(c => c.id === formData.classId);
        if (!selectedClass) {
          toast({ title: 'Selected class not found', variant: 'destructive' });
          return;
        }

        await createSectionMutation.mutateAsync({
          name: formData.name,
          grade: selectedClass.name,
          class_id: formData.classId
        });
        toast({ title: 'Section created successfully' });
      }
    } catch (error) {
      toast({ title: 'Error with section operation', variant: 'destructive' });
    }

    setDialogOpen(false);
    setEditingSection(null);
    setFormData({ name: '', classId: '' });
  };

  const handleEdit = (section: any) => {
    setEditingSection(section);
    setFormData({ name: section.name, classId: section.class_id || '' });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete section ${name}? This will delete all related enrollments and data.`)) return;
    
    try {
      await deleteSectionMutation.mutateAsync(id);
      toast({ title: 'Section deleted successfully' });
    } catch (error) {
      toast({ title: 'Error deleting section', variant: 'destructive' });
    }
  };

  if (sectionsLoading || classesLoading) return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <div className="h-8 w-48 rounded" style={{ backgroundColor: '#393E46' }}></div>
          <div className="h-4 w-64 rounded" style={{ backgroundColor: '#393E46' }}></div>
        </div>
        <div className="h-10 w-32 rounded" style={{ backgroundColor: '#393E46' }}></div>
      </div>
      <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
        <CardHeader>
          <div className="h-6 w-32 rounded" style={{ backgroundColor: '#222831' }}></div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center justify-between p-4 rounded" style={{ backgroundColor: '#222831' }}>
                <div className="space-y-2">
                  <div className="h-4 w-32 rounded" style={{ backgroundColor: '#393E46' }}></div>
                  <div className="h-3 w-24 rounded" style={{ backgroundColor: '#393E46' }}></div>
                </div>
                <div className="flex gap-2">
                  <div className="h-8 w-8 rounded" style={{ backgroundColor: '#393E46' }}></div>
                  <div className="h-8 w-8 rounded" style={{ backgroundColor: '#393E46' }}></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" style={{ color: '#EEEEEE' }}>Section Management</h1>
          <p style={{ color: '#EEEEEE', opacity: 0.7 }}>Manage school sections and grades</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => { setEditingSection(null); setFormData({ name: '', classId: '' }); }} className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
              <Plus className="mr-2 h-4 w-4" />
              Add Section
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingSection ? 'Edit Section' : 'Create Section'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium">Class</label>
                <Select value={formData.classId} onValueChange={(value) => setFormData({ ...formData, classId: value })}>
                  <SelectTrigger style={{ backgroundColor: '#222831', color: '#EEEEEE', borderColor: '#393E46' }}>
                    <SelectValue placeholder="Select a class" />
                  </SelectTrigger>
                  <SelectContent style={{ backgroundColor: '#393E46', color: '#EEEEEE', borderColor: '#222831' }}>
                    {classes.map((cls: any) => (
                      <SelectItem key={cls.id} value={cls.id} style={{ color: '#EEEEEE' }}>
                        {cls.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium">Section</label>
                <Select value={formData.name} onValueChange={(value) => setFormData({ ...formData, name: value })}>
                  <SelectTrigger style={{ backgroundColor: '#222831', color: '#EEEEEE', borderColor: '#393E46' }}>
                    <SelectValue placeholder="Select section" />
                  </SelectTrigger>
                  <SelectContent style={{ backgroundColor: '#393E46', color: '#EEEEEE', borderColor: '#222831' }}>
                    <SelectItem value="A" style={{ color: '#EEEEEE' }}>A</SelectItem>
                    <SelectItem value="B" style={{ color: '#EEEEEE' }}>B</SelectItem>
                    <SelectItem value="C" style={{ color: '#EEEEEE' }}>C</SelectItem>
                    <SelectItem value="D" style={{ color: '#EEEEEE' }}>D</SelectItem>
                    <SelectItem value="E" style={{ color: '#EEEEEE' }}>E</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {formData.classId && formData.name && (
                <div className="p-3 bg-secondary/20 rounded-lg">
                  <label className="text-sm font-medium text-muted-foreground">Preview:</label>
                  <p className="text-lg font-semibold">
                    {classes.find(c => c.id === formData.classId)?.name} {formData.name}
                  </p>
                </div>
              )}
              <Button type="submit" className="w-full border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>
                {editingSection ? 'Update' : 'Create'} Section
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-0" style={{ backgroundColor: '#393E46' }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2" style={{ color: '#EEEEEE' }}>
            <Building className="h-5 w-5" style={{ color: '#00ADB5' }} />
            All Sections
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {sections.map((section: any) => (
              <div key={section.id} className="flex items-center justify-between p-4 rounded" style={{ backgroundColor: '#222831' }}>
                <div className="flex-1">
                  <h3 className="font-medium" style={{ color: '#EEEEEE' }}>{section.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge className="border-0" style={{ backgroundColor: '#00ADB5', color: '#EEEEEE' }}>{section.grade}</Badge>
                    <span className="text-sm" style={{ color: '#EEEEEE', opacity: 0.7 }}>
                      {new Date(section.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => handleEdit(section)} style={{ color: '#EEEEEE' }}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => handleDelete(section.id, section.name)}
                    className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}