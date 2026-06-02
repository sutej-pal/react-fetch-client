import { memo } from 'react';
import { File as FileIcon, FileImage, FileVideo } from 'lucide-react';

export const FileTypeIcon = memo(function FileTypeIcon({
  file,
  className,
}: {
  file: File;
  className?: string;
}) {
  const iconClass = className ?? 'h-5 w-5';
  if (file.type.startsWith('image/')) {
    return <FileImage className={iconClass} strokeWidth={1.75} aria-hidden />;
  }
  if (file.type.startsWith('video/')) {
    return <FileVideo className={iconClass} strokeWidth={1.75} aria-hidden />;
  }
  return <FileIcon className={iconClass} strokeWidth={1.75} aria-hidden />;
});
