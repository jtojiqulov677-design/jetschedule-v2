'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Download, Upload, FileSpreadsheet, FileJson, FileUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';

type DataType = 'teachers' | 'subjects' | 'classes' | 'rooms';
type FileFormat = 'csv' | 'json';

interface ImportExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDataType?: DataType;
}

// Sample data templates for export (shows expected CSV format)
const EXPORT_TEMPLATE_DATA: Record<DataType, Record<string, string | number>[]> = {
  teachers: [
    { id: '1', firstName: 'Aziza', lastName: 'Karimova', phone: '+998****4567', email: 'aziza@school.uz', employmentType: 'fullTime', maxHoursDay: 6, maxHoursWeek: 30 },
    { id: '2', firstName: 'Bobur', lastName: 'Alimov', phone: '+998****4568', email: 'bobur@school.uz', employmentType: 'fullTime', maxHoursDay: 6, maxHoursWeek: 30 },
    { id: '3', firstName: 'Dilnoza', lastName: 'Raxmatullayeva', phone: '+998****4569', email: 'dilnoza@school.uz', employmentType: 'partTime', maxHoursDay: 4, maxHoursWeek: 18 },
  ],
  subjects: [
    { id: '1', name: 'Matematika', shortName: 'Mat', color: '#3b82f6' },
    { id: '2', name: 'Ona tili', shortName: 'OT', color: '#ef4444' },
    { id: '3', name: 'Ingliz tili', shortName: 'Ing', color: '#8b5cf6' },
    { id: '4', name: 'Fizika', shortName: 'Fiz', color: '#f59e0b' },
  ],
  classes: [
    { id: '1', name: '5A', gradeLevel: 5, capacity: 30 },
    { id: '2', name: '5B', gradeLevel: 5, capacity: 28 },
    { id: '3', name: '9A', gradeLevel: 9, capacity: 25 },
    { id: '4', name: '9B', gradeLevel: 9, capacity: 27 },
  ],
  rooms: [
    { id: '1', name: 'Fizika lab', shortName: '101', capacity: 30, floor: 1 },
    { id: '2', name: 'Kimyo lab', shortName: '102', capacity: 25, floor: 1 },
    { id: '3', name: 'Kompyuter xonasi', shortName: '201', capacity: 20, floor: 2 },
  ],
};

function toCsv(data: Record<string, string | number>[]): string {
  if (data.length === 0) return '';
  const headers = Object.keys(data[0]);
  const rows = data.map((row) =>
    headers.map((h) => {
      const val = String(row[h] ?? '');
      return val.includes(',') || val.includes('"') ? `"${val.replace(/"/g, '""')}"` : val;
    }).join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

function parseCsv(text: string): Record<string, string>[] {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map((line) => {
    const values = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = values[i] ?? '';
    });
    return obj;
  });
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ImportExportDialog({ open, onOpenChange, defaultDataType = 'teachers' }: ImportExportDialogProps) {
  const t = useTranslations('importExport');
  const tc = useTranslations('common');

  const [activeTab, setActiveTab] = React.useState<'export' | 'import'>('export');
  const [dataType, setDataType] = React.useState<DataType>(defaultDataType);
  const [format, setFormat] = React.useState<FileFormat>('csv');
  const [importedData, setImportedData] = React.useState<Record<string, string>[] | null>(null);
  const [importFileName, setImportFileName] = React.useState<string>('');
  const [isDragOver, setIsDragOver] = React.useState(false);

  React.useEffect(() => {
    if (defaultDataType) setDataType(defaultDataType);
  }, [defaultDataType]);

  const handleExport = () => {
    const data = EXPORT_TEMPLATE_DATA[dataType];
    if (format === 'csv') {
      downloadFile(toCsv(data), `${dataType}.csv`, 'text/csv');
    } else {
      downloadFile(JSON.stringify(data, null, 2), `${dataType}.json`, 'application/json');
    }
  };

  const handleFileUpload = (file: File) => {
    setImportFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      try {
        if (file.name.endsWith('.json')) {
          const parsed = JSON.parse(text);
          setImportedData(Array.isArray(parsed) ? parsed : [parsed]);
        } else {
          setImportedData(parseCsv(text));
        }
      } catch {
        setImportedData(null);
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileUpload(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
  };

  const handleImportConfirm = () => {
    // Mock: just close the dialog
    setImportedData(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="size-5 text-indigo-600" />
            {tc('import')} / {tc('export')}
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'export' | 'import')}>
          <TabsList className="w-full">
            <TabsTrigger value="export" className="flex-1">
              <Download className="size-3.5 mr-1.5" />
              {tc('export')}
            </TabsTrigger>
            <TabsTrigger value="import" className="flex-1">
              <Upload className="size-3.5 mr-1.5" />
              {tc('import')}
            </TabsTrigger>
          </TabsList>

          {/* Export Tab */}
          <TabsContent value="export" className="space-y-4 mt-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('selectDataType')}</label>
              <Select value={dataType} onValueChange={(v) => setDataType(v as DataType)}>
                <SelectTrigger className="w-full">
                  <SelectValue>
                    {{ teachers: "O'qituvchilar", subjects: 'Fanlar', classes: 'Sinflar', rooms: 'Xonalar' }[dataType] ?? dataType}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="teachers">O&apos;qituvchilar</SelectItem>
                  <SelectItem value="subjects">Fanlar</SelectItem>
                  <SelectItem value="classes">Sinflar</SelectItem>
                  <SelectItem value="rooms">Xonalar</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">{t('selectFormat')}</label>
              <div className="flex gap-2">
                <Button
                  variant={format === 'csv' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFormat('csv')}
                  className="flex-1"
                >
                  <FileSpreadsheet className="size-3.5 mr-1.5" />
                  {t('csv')}
                </Button>
                <Button
                  variant={format === 'json' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFormat('json')}
                  className="flex-1"
                >
                  <FileJson className="size-3.5 mr-1.5" />
                  {t('json')}
                </Button>
              </div>
            </div>

            <div className="rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground">
              {t('downloadReady')}: <span className="font-medium text-foreground">{dataType}.{format}</span>
              <div className="mt-1 text-xs">
                {EXPORT_TEMPLATE_DATA[dataType].length} ta yozuv
              </div>
            </div>

            <Button className="w-full" onClick={handleExport}>
              <Download className="size-4 mr-1.5" />
              {tc('export')}
            </Button>
          </TabsContent>

          {/* Import Tab */}
          <TabsContent value="import" className="space-y-4 mt-4">
            {/* Dropzone */}
            <div
              className={`relative rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
                isDragOver
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/20'
                  : 'border-muted-foreground/25 hover:border-muted-foreground/50'
              }`}
              onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
            >
              <FileUp className="size-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm font-medium">{t('dragDrop')}</p>
              <p className="text-xs text-muted-foreground mt-1">CSV, JSON</p>
              <input
                type="file"
                accept=".csv,.json"
                className="absolute inset-0 cursor-pointer opacity-0"
                onChange={handleFileInput}
              />
            </div>

            {/* Preview */}
            {importedData && importedData.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{t('preview')}</span>
                  <Badge variant="secondary">{importFileName}</Badge>
                </div>
                <ScrollArea className="h-48 rounded-md border">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        {Object.keys(importedData[0]).map((key) => (
                          <th key={key} className="p-2 text-left font-medium">
                            {key}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {importedData.slice(0, 10).map((row, i) => (
                        <tr key={i} className="border-b">
                          {Object.values(row).map((val, j) => (
                            <td key={j} className="p-2 truncate max-w-[120px]">
                              {String(val)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </ScrollArea>
                <div className="text-xs text-muted-foreground">
                  {importedData.length} ta yozuv topildi
                </div>
                <Button className="w-full" onClick={handleImportConfirm}>
                  <Upload className="size-4 mr-1.5" />
                  {t('importSuccess')}
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
