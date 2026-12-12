export interface TrackItem {
  id: string;
  title: string;
  duration: string;
  file?: File;
  opfsPath?: string;
  source?: string;
}

export interface PlaylistAddedDetail {
  playlistName: string;
  tracks: TrackItem[];
}
