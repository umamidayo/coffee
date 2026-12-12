'use strict';
// Kinds of files, by name ending: which folder a download goes to, its icon and the downloads filter.

const TYPES = [
  { id: 'image', name: 'Images', hint: 'JPG, PNG, GIF, WebP', suggest: 'pictures', ext: 'jpg jpeg jfif png gif webp avif bmp svg ico tif tiff heic heif psd' },
  { id: 'music', name: 'Music', hint: 'MP3, WAV, FLAC', suggest: 'music', ext: 'mp3 wav flac m4a aac ogg oga opus wma aif aiff mid midi' },
  { id: 'video', name: 'Videos', hint: 'MP4, MKV, WebM', suggest: 'videos', ext: 'mp4 m4v mkv webm mov avi wmv mpg mpeg flv 3gp' },
  { id: 'document', name: 'Documents', hint: 'PDF, Word, Excel, text', suggest: 'documents', ext: 'pdf doc docx odt rtf txt md xls xlsx ods csv ppt pptx odp epub' },
  { id: 'archive', name: 'Compressed files', hint: 'ZIP, RAR, 7Z', suggest: 'downloads', ext: 'zip rar 7z tar gz tgz bz2 xz zst' },
];
const byExt = new Map(TYPES.flatMap((t) => t.ext.split(' ').map((e) => [e, t.id])));
for (const e of ['exe', 'msi', 'msix', 'msixbundle', 'appx', 'appxbundle']) byExt.set(e, 'program'); // shown as programs, but no folder of their own

/** The kind of file `name` is ('' when it's none of these). */
const typeOf = (name) => byExt.get((/\.([a-z0-9]+)$/i.exec(name) || ['', ''])[1].toLowerCase()) || '';

module.exports = { TYPES, typeOf };
