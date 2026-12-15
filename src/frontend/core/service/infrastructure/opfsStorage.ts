import type { TrackItem } from '../playlist/types';

export async function fetchAvailableTracks(
  test?: string,
): Promise<TrackItem[]> {
  if (test)
    return [
      {
        id: 'lib-1',
        title: 'Ambient Intro',
        duration: '02:14',
        source: '/audio/intro.mp3',
      },
      {
        id: 'lib-2',
        title: 'Midnight Synth',
        duration: '03:48',
        source: '/audio/synth.mp3',
      },
      {
        id: 'lib-3',
        title: 'Deep Focus Loop',
        duration: '04:05',
        source: '/audio/loop.mp3',
      },
    ];
  return [];
}

export async function saveFileToOPFS(
  file: File,
  trackId: string,
): Promise<string> {
  const root = await navigator.storage.getDirectory();
  const audioDir = await root.getDirectoryHandle('audio-tracks', {
    create: true,
  });

  const ext = file.name.split('.').pop() || 'bin';
  const fileName = `${trackId}.${ext}`;
  const fileHandle = await audioDir.getFileHandle(fileName, { create: true });

  const writable = await fileHandle.createWritable();
  await file.stream().pipeTo(writable);
  console.log(
    `File->: ${file.name} string, ${file.size} number, ${file.type} string`,
  );

  return `audio-tracks/${fileName}`;
}
