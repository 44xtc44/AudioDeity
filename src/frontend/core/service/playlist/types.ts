export interface TrackItem {
  id: string;
  title: string;
  duration: string;
  file?: File;
  opfsPath?: string;
  source?: string;
}

export interface PlaylistAddedDetail {
  playlistId: string;
  playlistName: string;
  tracks: TrackItem[];
}
