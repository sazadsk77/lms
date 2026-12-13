export interface AddVideoPayload {
  title: string;
  video_url: string;
  folder_id: number;
  thumbnail_url?: string | null;
  school_id?: number;
  teacher_id?: number;
  created_by?: string;
}

export interface UpdateVideoPayload {
  video_id: number;
  folder_id?: number;
  title?: string;
  video_url?: string;
  thumbnail_url?: string;
  school_id?: number;
  teacher_id?: number;
}

export interface MoveVideoPayload {
  video_id: number;
  target_folder_id: number;
  school_id?: number;
  teacher_id?: number;
}

export interface DeleteVideoParams {
  vid: number;
  folder_id?: number;
}
