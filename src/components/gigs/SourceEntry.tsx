import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, ExternalLink } from "lucide-react";
import { toast } from "sonner";

interface Source {
  id: string;
  title: string;
  url: string;
  outlet: string;
  dateAccessed: string;
}

interface SourceEntryProps {
  sources: Source[];
  onSourcesChange: (sources: Source[]) => void;
  minSources?: number;
  maxSources?: number;
  className?: string;
}

const SourceEntry = ({
  sources,
  onSourcesChange,
  minSources = 3,
  maxSources = 10,
  className = ""
}: SourceEntryProps) => {
  const [editingSource, setEditingSource] = useState<Partial<Source> | null>(null);

  const addNewSource = () => {
    if (sources.length >= maxSources) {
      toast.error(`Maximum ${maxSources} sources allowed`);
      return;
    }

    const newSource: Source = {
      id: Date.now().toString(),
      title: '',
      url: '',
      outlet: '',
      dateAccessed: new Date().toISOString().split('T')[0]
    };

    setEditingSource(newSource);
  };

  const saveSource = () => {
    if (!editingSource) return;

    // Validation
    if (!editingSource.title?.trim()) {
      toast.error('Source title is required');
      return;
    }
    if (!editingSource.url?.trim()) {
      toast.error('Source URL is required');
      return;
    }
    if (!editingSource.outlet?.trim()) {
      toast.error('Source outlet is required');
      return;
    }

    // Validate URL format
    try {
      new URL(editingSource.url);
    } catch {
      toast.error('Please enter a valid URL');
      return;
    }

    const sourceToSave = editingSource as Source;
    
    // Check if editing existing source
    const existingIndex = sources.findIndex(s => s.id === sourceToSave.id);
    if (existingIndex >= 0) {
      const updatedSources = [...sources];
      updatedSources[existingIndex] = sourceToSave;
      onSourcesChange(updatedSources);
    } else {
      onSourcesChange([...sources, sourceToSave]);
    }

    setEditingSource(null);
    toast.success('Source saved successfully');
  };

  const editSource = (source: Source) => {
    setEditingSource({ ...source });
  };

  const deleteSource = (sourceId: string) => {
    const updatedSources = sources.filter(s => s.id !== sourceId);
    onSourcesChange(updatedSources);
    toast.success('Source removed');
  };

  const cancelEdit = () => {
    setEditingSource(null);
  };

  const updateEditingSource = (field: keyof Source, value: string) => {
    if (!editingSource) return;
    setEditingSource({
      ...editingSource,
      [field]: value
    });
  };

  const isValidSources = sources.length >= minSources;

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="text-sm">Sources</span>
          <div className="flex items-center space-x-2">
            <Badge variant={isValidSources ? "default" : "destructive"} className="text-xs">
              {sources.length}/{minSources}+ required
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={addNewSource}
              disabled={sources.length >= maxSources}
              className="h-6 px-2"
            >
              <Plus className="w-3 h-3" />
            </Button>
          </div>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Existing Sources */}
        {sources.map((source, index) => (
          <div key={source.id} className="border rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Source {index + 1}</span>
              <div className="flex items-center space-x-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => window.open(source.url, '_blank')}
                  className="h-6 w-6 p-0"
                >
                  <ExternalLink className="w-3 h-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => editSource(source)}
                  className="h-6 w-6 p-0 text-blue-600"
                >
                  ✏️
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteSource(source.id)}
                  className="h-6 w-6 p-0 text-red-600"
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </div>
            
            <div className="text-xs space-y-1">
              <div>
                <span className="font-medium">Title:</span> {source.title}
              </div>
              <div>
                <span className="font-medium">Outlet:</span> {source.outlet}
              </div>
              <div>
                <span className="font-medium">Date:</span> {source.dateAccessed}
              </div>
              <div className="truncate">
                <span className="font-medium">URL:</span> 
                <a 
                  href={source.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline ml-1"
                >
                  {source.url}
                </a>
              </div>
            </div>
          </div>
        ))}

        {/* Source Editing Form */}
        {editingSource && (
          <Card className="border-2 border-primary/20 bg-primary/5">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold">
                  {sources.find(s => s.id === editingSource.id) ? 'Edit Source' : 'Add New Source'}
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <Label htmlFor="source-title" className="text-xs">Title *</Label>
                  <Input
                    id="source-title"
                    value={editingSource.title || ''}
                    onChange={(e) => updateEditingSource('title', e.target.value)}
                    placeholder="Article or source title"
                    className="h-8 text-xs"
                  />
                </div>

                <div>
                  <Label htmlFor="source-url" className="text-xs">URL *</Label>
                  <Input
                    id="source-url"
                    type="url"
                    value={editingSource.url || ''}
                    onChange={(e) => updateEditingSource('url', e.target.value)}
                    placeholder="https://example.com/article"
                    className="h-8 text-xs"
                  />
                </div>

                <div>
                  <Label htmlFor="source-outlet" className="text-xs">Outlet *</Label>
                  <Input
                    id="source-outlet"
                    value={editingSource.outlet || ''}
                    onChange={(e) => updateEditingSource('outlet', e.target.value)}
                    placeholder="News outlet or publication name"
                    className="h-8 text-xs"
                  />
                </div>

                <div>
                  <Label htmlFor="source-date" className="text-xs">Date Accessed</Label>
                  <Input
                    id="source-date"
                    type="date"
                    value={editingSource.dateAccessed || ''}
                    onChange={(e) => updateEditingSource('dateAccessed', e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              <div className="flex space-x-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={cancelEdit}
                  className="flex-1 h-8"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={saveSource}
                  className="flex-1 h-8"
                >
                  Save Source
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Requirements */}
        <div className="text-xs text-muted-foreground bg-muted/30 p-3 rounded">
          <div className="font-medium mb-1">Source Requirements:</div>
          <ul className="space-y-1">
            <li>• Minimum {minSources} credible sources required</li>
            <li>• Include article title, outlet, and URL</li>
            <li>• Sources must be accessible and relevant</li>
            <li>• Avoid duplicate sources from same outlet</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default SourceEntry;
