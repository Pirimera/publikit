import { Sparkles, Trash2, Upload } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@publikit/ui';
import { cn } from '@publikit/utils';
import { useImagePickerContext } from '../lib/context';
import type { ImagePickerContentProps } from '../types';
import { ImagePickerCrop } from './ImagePickerCrop';
import { ImagePickerPresets } from './ImagePickerPresets';
import { ImagePickerUpload } from './ImagePickerUpload';

/**
 * The picker dialog: presets / upload tabs (or upload alone), remove, then the crop step.
 * Place it next to `ImagePickerTrigger`, or alone for a host-owned open button.
 */
export function ImagePickerContent({ title: titleProp, className }: ImagePickerContentProps) {
  const picker = useImagePickerContext('ImagePickerContent');
  const SparklesIcon = picker.slots?.sparkles ?? Sparkles;
  const UploadIcon = picker.slots?.upload ?? Upload;
  const TrashIcon = picker.slots?.trash ?? Trash2;
  const blocked = picker.disabled || picker.processing;
  const title =
    titleProp ?? (picker.isOnboarding ? picker.labels.chooseTitle : picker.labels.changeTitle);

  return (
    <Dialog open={picker.open} onOpenChange={picker.setOpen}>
      <DialogContent className={cn('max-w-lg gap-0 p-0', className)} data-slot="image-picker-content">
        {picker.cropMode ? (
          <>
            <DialogTitle className="sr-only">{picker.labels.cropTitle}</DialogTitle>
            <ImagePickerCrop />
          </>
        ) : (
          <>
            <DialogHeader className="border-b border-border p-4 pe-12 text-start">
              <DialogTitle>{title}</DialogTitle>
            </DialogHeader>

            {picker.showPresets ? (
              <Tabs defaultValue="presets" className="p-4">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="presets" className="gap-2">
                    <SparklesIcon className="size-4" />
                    {picker.labels.presetsTab}
                  </TabsTrigger>
                  <TabsTrigger disabled={picker.processing} value="upload" className="gap-2">
                    <UploadIcon className="size-4" />
                    {picker.labels.uploadTab}
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="presets" className="mt-4">
                  <ImagePickerPresets />
                </TabsContent>
                <TabsContent value="upload" className="mt-4">
                  <ImagePickerUpload />
                </TabsContent>
              </Tabs>
            ) : (
              <div className="p-4">
                <ImagePickerUpload />
              </div>
            )}

            {picker.showRemove && picker.selectedUrl ? (
              <div className="border-t border-border p-4" data-slot="image-picker-remove">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="w-full gap-2 text-destructive hover:text-destructive"
                  disabled={blocked}
                  onClick={() => {
                    void picker.remove().then(ok => { if (ok) picker.setOpen(false); });
                  }}
                >
                  <TrashIcon className="size-4" />
                  {picker.labels.removeLabel}
                </Button>
              </div>
            ) : null}
          </>
        )}
        {picker.processing && !picker.cropMode && (
          <p role="status" className="px-4 pb-4 text-sm">
            {picker.uploading ? picker.labels.uploading : picker.labels.processing}
          </p>
        )}
        {picker.error && <p role="alert" className="px-4 pb-4 text-sm text-destructive">{picker.error}</p>}
      </DialogContent>
    </Dialog>
  );
}
